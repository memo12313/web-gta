import {SPECIAL_MODELS_RESOURCE_ID,SPECIAL_PED_MODELS} from '../engine/ScmCutscene';
import {inArea} from '../engine/areaCode';
import {createPartnerChat,stepPartnerChat,type PartnerChatState} from './nativePartnerChat';
import type {NativePointLights} from '../world/nativePointLights';
import {DEFAULT_CONTACT_SURFACE_BRIGHTNESS} from '../world/nativePostEffects';
import {nativeContactLightMultiplier} from './nativeContactLighting';
import {pedReactionMotion,setCharacterAnim} from '../animation/pedReactionMotion';
import {NativeEntityScanner,NativePedScanner,PED_BOUND_RADIUS,pedScanDistanceSquared} from '../ped/nativePedScanner';
import {attackWaveWeapon} from './GangWars';
import {runOverShake} from '../engine/nativePadShakes';
import {deadPedWeaponDrops} from './WeaponDrops';
import {weaponAtStartOfFight} from '../ped/nativeFightWeapon';
import {FOLLOWER_PAUSE_SECONDS,FOLLOWER_STAND_SECONDS,FOLLOWER_STUCK_SECONDS,FOLLOWER_UNSTICK_RANGE,FOLLOWER_UNSTICK_SECONDS,GROUP_TELEPORT_OFFSETS,PLAYER_GROUP_SEPARATION_RANGE,gangFollowerGait,gangFollowerOffset,recruitRoom,weaponWhenJoiningGang,type GangFollowerState} from './groupFormation';
import { CHEATS, megaPunchBlow, populationThemeActive, type PopulationTheme } from './nativeCheats';
import { ZONE_GANG_COUNT } from '../engine/ScmZones';
import {GangPedRoster,ZonePedRoster,raceAllowed,type PedZoneGroups} from './nativePedRoster';
import {newPedTypeOrder,gangToCreateMembersOf,type PopulationTargets} from '../assets/populationCycle';
import type {WorldAttractor} from './nativeScene';
import {PED_ATTRACTOR} from '../assets/twoDEffect';
import {AttractorQueue,NativeAttractorScanTimer,attractorAllowsModel,scriptedAttractorDistance,type ScriptedAttractorCandidate,type ScriptedAttractorScan} from './nativeAttractors';
import {startLookAt,stepLookAt,shouldStartLookAt,lookAtDurationMs,LOOK_AT_RANGE,type LookAtTask} from './nativeIkLookAt';
import {NATIVE_JUMP_GRAVITY,NATIVE_PED_AIR_RESISTANCE,turnToward} from './nativePlayerLocomotion';
import {CLIMB,NativeClimbTask,initialClimbHeight,testForClimb,type ClimbEntity,type ClimbPedState} from '../ped/nativeClimb';
import {landingDamage} from './health';
import {deadPedDecisionTask} from '../ped/nativeDeadPedDecision';
import {gangMemberArmed,randomGangWeapon} from './nativeGangWeapons';
import {draggedOutDecisionTask} from '../ped/nativeJackedDecision';
/** The attractor types the street uses: ATMs, seats, bus stops, pizza counters, shop windows (LOOK_AT) and steps. */
const ATTRACTOR_TYPES=new Set<number>([PED_ATTRACTOR.atm,PED_ATTRACTOR.seat,PED_ATTRACTOR.stop,PED_ATTRACTOR.pizza,PED_ATTRACTOR.shelter,PED_ATTRACTOR.lookAt,PED_ATTRACTOR.step]);
const DEFAULT_SEATED_TASK_SECONDS=9999.999; // gDefaultTaskTime in milliseconds.
function isEnabledAttractor(a:WorldAttractor){
 return !a.objectOwner?.broken&&(((a.flags??0)&1)===0||!!a.enableDisabledAttractors);
}
function matchesAttractorOwner({effect}:AttractorQueue,a:WorldAttractor){
 return effect.objectOwner===a.objectOwner&&(a.objectHandle===undefined||effect.position.every((value,i)=>value===a.position[i]));
}
import {SpecificDrivers} from './nativeCarDrivers';
import {deadPedMoney,pedMoneyCount} from './MoneyDrops';
import {stepNpcCommandBurst,stepNpcGun,type NpcGunState} from './npcGun';
import {npcShotEnd,shotgunPelletCount,shotgunPelletOffset,SHOTGUN_TYPES} from './npcGun';
import type {DamageKind} from '../weapons/WeaponSystem';
import {WALK_ROUND_PAD,routeRoundObject,stepCarDoorRoute,walkRoundCar,walkRoundFootprint,type BoxFootprint,type CarDoorRoute,type V2} from '../ped/nativeWalkRoundCar';
import {walkRoundObjectPoseChanged} from '../ped/nativeWalkRoundObject';
import {WalkRoundBuildingRoute,buildingCollisionFacing,type V3 as NativeV3} from '../ped/nativeWalkRoundBuilding';
import {followersToRemove} from '../ped/nativePedGroup';
import {FOLLOW_NODE_POINT_RADIUS,FOLLOW_NODE_SLOW_DOWN_DISTANCE,FOLLOW_NODE_TARGET_TOLERANCE,cornerMoveRatio,cornerSlowing,planFollowNodeRoute,type CornerSlowing,type NodeRouteOptions} from './nativeFollowNodeRoute';
import {INTERIOR_ROUTE_POINT_RADIUS,planInteriorPedRoute} from './interiorPedRoute';
import {CAR_DOOR_SEEK_SECONDS,GO_STRAIGHT_MOVE_STATE_RADIUS,SWAT_ROPE_LENGTH,SWAT_ROPE_NODES,SWAT_ROPE_SECONDS,SWAT_ROPE_SHARE_PER_SECOND,swatRopePoint,achieveHeadingStep,carDoorApproach,carDoorInRange,goToPointArrived,goToPointCircled,goToPointMoveState,nextRoutePoint,patrolRouteStart,type ScriptedPedOrder,slideToCoordStep,SLIDE_DURATION,SLIDE_HEADING_TOLERANCE} from './nativeScriptedPedTasks';
import {NativeFollowFootsteps} from './nativeFollowFootsteps';
import {ACQUAINTANCE_DISLIKE,ACQUAINTANCE_HATE,ACQUAINTANCE_IGNORE,ACQUAINTANCE_LIKE,ACQUAINTANCE_RESPECT,NATIVE_PED_TYPES,NativeAcquaintance,nativePedType,pedTypeName,pedTypeInfo,policeDontCareAboutPedType,sameNonCivilianPedType,type Acquainted} from '../ped/nativeAcquaintance';
import {allowsScriptThreatScan,type PedThreatScanSettings} from './nativeRiderThreat';
export {pedTypeName,type Acquainted} from '../ped/nativeAcquaintance';
import {npcPedCanDamagePlayer} from '../ped/nativeNpcPlayerDamage';
import {npcFootBulletCritical} from '../ped/nativeNpcCritical';
import {characterMovement,liftedCharacterCenter,shiftedCharacterCenter,type PedPlacement} from './characterMovement';
import type {ScriptPedPlacement} from './ScmPedPool';
import {resolveDeferredScriptGround,type DeferredScriptGround} from './fixedGround';
import {ANIM_ID,NATIVE_DAMAGE_CLIPS,PED_PIECE,PEDMOVE,WEAPON,browserLocalDirection,computeDamageEventAnim,computeDeathAnim,damageSourceFight,isPartialShotHit,type DamageAnimResult,type MeleeFight} from '../combat/nativeDamageAnim';
import {pedPieceAt} from '../combat/nativePedHitSpheres';
export {pedPieceAt} from '../combat/nativePedHitSpheres';
export {setCharacterAnim} from '../animation/pedReactionMotion';
import {CANNON_PUSH_RANGE2,waterCannonPedSpeed} from './nativeWaterCannon';
import {PED_ORIGIN_HEIGHT,SWIM,SWIM_STOP_TIME,aiSwimStroke,pedFloatDepth,swimSubmergeZ,type SwimState} from './nativeSwim';
import type {BulletLineOptions} from '../weapons/bulletLine';
import {skinnedPedBulletLine,type SkinnedPedBulletTarget,type NpcBulletImpact,type NpcBulletShooter} from '../weapons/skinnedPedBulletLine';
import {WEAPON_FLAG,hasWeaponFlag} from '../weapons/weaponData';
import {pedVehicleImpact,PED_MASS,killPedWithCarTask} from '../combat/nativeCarPedHit';
import {vehiclePedContact} from './vehiclePedContact';
import {PED_SOLVER_GROUPS} from './solverGroups';
import {getUpClip,getUpBlockedBy,isFrontClip,GET_UP_CLEAR_RADIUS} from '../ped/nativeGetUp';
import {gangAbuseContext,stareInRange,stareStandSeconds,stareTalkClip,stareTimeoutSeconds,stepStare,type StareState} from '../ped/nativeStareAtPed';
import {WindowsCrtRandom} from '../core/WindowsCrtRandom';
import {playerCollisionWithPedResponse} from '../ped/nativePlayerBump';
import { NATIVE_UNARMED_STAGES, NATIVE_UNARMED_RANGE, NATIVE_MELEE_COMBOS, NATIVE_PISTOL_WHIP_STAGE, MELEE_SWING_CLIPS, attackLineDistance, fightingStyleCombo, giveScriptMeleeAttack, npcMeleeOpener, type NpcMeleeMove } from './nativeMelee';
import { nextChainIndex, resolveStrike, chainCooldown, inStrikeCone } from '../combat/meleeChain';
import { groundMeleeTargetWithinReach, meleePathClear, meleeSphereContact, meleeStrikeProbes } from '../combat/meleeContact';
import { decideDamageResponse, applyDamageResponse } from '../ped/brain';
import { PLAYER_ATTACK_MULT,playerPunchDamage,npcPunchDamage,healthAfter,healthAfterFloat32,pedDamageFactor,spendPedArmour,spendPedArmourFloat32 } from '../ped/damage';
import {copArmour,type PedVitals} from '../ped/nativeCopVitals';
export {copArmour,copHealth} from '../ped/nativeCopVitals';
export {healthAfter} from '../ped/damage';
import {bulletProofVestStops,isInstantHitGun,type BulletDamageProtection} from '../ped/bulletProofs';
export {bulletProofVestStops,isInstantHitGun} from '../ped/bulletProofs';
import {ARREST_DOWN_TIME,ARREST_HEIGHT,COP_DOOR_SPEED_LIMIT,arrestOpensDriverDoor,copCanArrest,policePursuitWeapon,type CopWeapon} from '../police/nativeArrest';
import type {CarEntry,OutsideDoorPhase,Side} from './CarEntry';
import {DOOR,MODEL_FLAG} from './nativeDoor';
import {isStoppedForBusBoarding} from './nativeVehiclePassengers';
import {ANIM_GROUP,VEHICLE_ANIM_SPECIAL} from '../assets/vehicleAnimGroups';
import {ReactToGunAimedAt,GANG_SEEING_RANGE,gunAimedAtAffects,gunAimedAtResponse} from '../ped/nativeGunAimedAt';
import {eventSoundLevel} from '../ped/nativeSoundEvents';
import {canSeeGunshot,gunshotSenseRange,gunshotWhizzedBy,gunshotWithinRange,type HeardGunshot} from '../ped/nativeGunshotSense';
import {EVENT,EVENT_PRIORITY,RELATIONSHIP,TASK,isKillTaskAppropriate,makeDecision,sourceRelationship,takesPriorityOverCurrentEvent,wantsInformGroup,type DecisionMaker,type Relationship} from '../ped/nativeDecisionMaker';
import {potentialGetRunOver,vehiclePotentialCollisionResponse,type GetRunOverVehicle} from '../ped/nativeGetRunOver';
import {deadPedTyreBlood} from './nativeTyreBlood';
import {bulletTyreHit,pushShotVehicle} from '../weapons/bulletVehicle';
import {findNextNodeWandering,wanderDirVector,wanderSector,wanderStep,wanderTargetOffset} from '../ped/nativeWander';
import {TRAFFIC_LIGHT,nativeTrafficLights} from '../world/nativeTrafficLights';
import { onscreenSpawnBand, offscreenSpawnBand, initialSpawnBand, pedCreationDistMultiplier, gangPartySize, gangFormationOffset, separationPush, maxGroupMembers, PED_SEEING_RANGE, TURF_KILL_THREATS_CHANCE, gangPedType, ACQUAINTANCE_SCAN_SECONDS, ACQUAINTANCE_RAISED_SCAN_SECONDS, ACQUAINTANCE_FIRST_SCAN_SECONDS, ACQUAINTANCE_EYE_HEIGHT } from './nativePopulation';
import RAPIER from '@dimforge/rapier3d-compat';
import {destroyCarTargetActive,type ScriptVehicleAttackTarget} from './scriptVehicleAttackTarget';
import {BufferGeometry,Line,LineBasicMaterial,Quaternion,Vector3,type Scene} from 'three';
import {modelObject} from '../assets/ModelObjects';
import type {WantedSystem} from './WantedSystem';
import {CRIME,updatePursuitRoster} from './nativeWanted';
import {NativeCharacter} from '../render/NativeCharacter';
import {openWorldPedestrians} from '../assets/worldPedestrians';
import type {PathArea,PathNode} from '../assets/pathNodes';
import type {Simulation} from './Simulation';
import type {WadeWalker} from './fx/WorldFx';
import {aiTyreBurstChance,WorldCar} from './WorldCar';
import type {WorldFleet} from './WorldFleet';
import type {NativeAnimation} from '../assets/ifp';
import {pedPlacementGround} from './nativePedPlacement';

type BusEntryPhase='align'|'locked'|'open'|'getIn'|'closeInside';
type BusEntryClip={key:string;clip:NativeAnimation;group:number};
type BusEntryClips=Partial<Record<BusEntryPhase,BusEntryClip>>;
type BusBoarding={phase?:BusEntryPhase|'stand'|'falling';clips?:BusEntryClips;time:number;finishing?:boolean};
type EscapeEntryPhase=Exclude<BusEntryPhase,'locked'>|'pullout';
type DriverEntry={vehicle:WorldCar;remaining:number;route?:CarDoorRoute};
type EscapeBoarding={car:WorldCar;entry:DriverEntry;phase?:EscapeEntryPhase;
 clips?:Partial<Record<EscapeEntryPhase,BusEntryClip>>;victimLeaving?:()=>boolean;time:number};
import type {WorldBike} from './WorldBike';
import type {WorldBoat} from './WorldBoat';
type PedBike=Pick<WorldBike,'body'|'nativeBody'|'occupied'|'boundRadius'|'quad'|'horn'|'autopilot'>;
/** A vehicle the ped strike pass tests: a car, or a bike, which CPhysical::ApplyCollision treats alike. */
type PedStriker={body:RAPIER.RigidBody;nativeBody:WorldCar['nativeBody'];occupied:boolean;boundRadius?:number;car?:WorldCar;/** A train carriage: CPhysical::ProcessCollisionSectorList's train branch decides the kill. */train?:boolean};

type Catalog=Awaited<ReturnType<typeof openWorldPedestrians>>;
type NpcMeleeClips=readonly [string,string,string,string];
type NpcMeleeTarget={
 position:RAPIER.Vector;body:RAPIER.RigidBody;reachable:boolean;protectWantedPlayer?:boolean;
 ped?:{actor:Pick<Simulation,'player'>;view?:NativeCharacter;down:boolean;gettingUp:boolean};
};
/** The weapons that choke (WEAPON_SPRAYCAN, WEAPON_EXTINGUISHER, WEAPON_TEARGAS). */
const CHOKING_WEAPONS=new Set([41,42,17]);
/** ePedType's PED_TYPE_COP and PED_TYPE_GANG2 (the Grove Street Families), as nativePedType numbers them. */
const PED_TYPE_PLAYER1=0,PED_TYPE_COP=6,PED_TYPE_GANG2=8,PED_TYPE_GANG7=13;
/** CPopulation::AddPed's choice for an armed civilian: WEAPON_PISTOL, _BASEBALLBAT, _SHOTGUN, _M4, _RLAUNCHER. */
const EVERYONE_ARMED_WEAPONS=[22,5,25,31,35] as const;
/** The slut magnet's: WEAPON_DILDO1, _DILDO2, _VIBE1, _VIBE2. */
const SLUT_MAGNET_WEAPONS=[10,11,12,13] as const;
/** eTaskType TASK_COMPLEX_AVOID_OTHER_PED_WHILE_WANDERING. */
const TASK_AVOID_OTHER_PED_WHILE_WANDERING=917;
/** CEventGunShot::AffectsPed's hearing range for game peds. */
export {GUN_SHOT_SENSE_RANGE} from '../ped/nativeGunshotSense';
const PED_STAND_PROBE = new RAPIER.Capsule(.6,.3);
// Trim the feet by the controller's skin width without reducing head clearance.
const PED_GET_UP_FOOT_CLEARANCE=.025;
const PED_GET_UP_STAND_PROBE=new RAPIER.Capsule(.6-PED_GET_UP_FOOT_CLEARANCE/2,.3);
const PED_FALLEN_PROBE = new RAPIER.Ball(.3);
const INTERIOR_ROUTE_PROBE = new RAPIER.Capsule(.54,.36);
const INTERIOR_ROUTE_ROTATION = {x:0,y:0,z:0,w:1};
/** CPedPlacement::IsPositionClearOfCars: the sphere at the ped's origin a car must be clear of before the get-up. */
const GET_UP_PROBE=new RAPIER.Ball(GET_UP_CLEAR_RADIUS),NO_ROTATION={x:0,y:0,z:0,w:1};
interface CarArrestTask {
 cop:Pedestrian;car:WorldCar;side:Side;phase:'approach'|OutsideDoorPhase|'failed';age:number;time:number;
 clip?:ReturnType<CarEntry['outsideDoorClip']>;
}
interface ScriptArrestRider {
 car:WorldCar;seat:number|'driver';health:number;gone:boolean;arrested?:boolean;
}
interface ScriptArrestOrder {
 kind:'arrestPed';target:number;door?:CarArrestTask;
 /** The arrest animation uses the seated NPC's original state if the actor's task is interrupted. */
 arrest?:{rider?:ScriptArrestRider};
}
function clearArrestDoorClip(task:CarArrestTask|undefined){
 if(task?.clip&&task.cop.view.reactionName===task.clip.key)task.cop.view.clearReaction();
}
function clearScriptArrest(p:Pedestrian){
 const order=p.order;if(order?.kind!=='arrestPed')return;
 clearArrestDoorClip(order.door);
 if(order.arrest&&p.view.reactionName==='arrestgun')p.view.clearReaction();
 if(order.arrest?.rider)order.arrest.rider.arrested=false;
 p.arrest=0;p.retaliate=0;p.foe=undefined;p.fight=undefined;p.walkRound=undefined;
}
export interface Pedestrian {
 /** Stable room identity assigned by the host while this actor is part of a shared session. */
 networkId?:number;networkControlled?:boolean;
 /** Decoded brightness from the most recent ground contact. */
 contactBrightness?:number;
 groundContactDue?:boolean;
 /** Browser death-task phase; latched after the actual death association finishes, independent of removal age. */
 deathState?:'dying'|'dead';
 pedScanner?:NativePedScanner<Pedestrian|'player'>;
 vehicleScanner?:NativeEntityScanner<ScanVehicle>;
 standardScanAt?:number;
 admiredVehicle?:{vehicle:ScanVehicle;until:number;look?:LookAtTask};
 /** The death animation finished before the first corpse hit; independent of the removal timer a medic refreshes.
  * A corpse hit then restarts FLOOR_HIT without returning the ped to its dying task. */
 corpseHitReady?:boolean;
 /** CPhysical::bRenderScorched after a vehicle-died event; a revived ped clears it. */
 renderScorched?:boolean;
 /** peds.ide ped type. */
 pedType?:string;
 /** CTaskComplexAvoidOtherPedWhileWandering: the ped in the way, the detour point, its time and any stand-still left. */
 avoid?:{ped:Pedestrian;detour:{x:number;z:number};time:number;stand:number};
 /** The attractor scan's countdown, the attractors already rolled, and whether the head-look is one. */
 attractScan:number;lookAtAttractor?:boolean;
 scriptedAttractorTimer?:NativeAttractorScanTimer;
 /** CTaskComplexWander::m_bAllNodesBlocked. */
 allNodesBlocked?:boolean;
 /** The eWeaponType a script gave the ped with GIVE_WEAPON_TO_CHAR, which it can ask after at once even while
  * the held model is still loading, and CWeapon::m_TotalAmmo for it. Ammo a script did not set is not counted:
  * the browser's own armed peds, a police unit's above all, reload without end as the original's do. */
 weaponType?:number;totalAmmo?:number;
 /** physicalFlags.bDontApplySpeed, which FREEZE_CHAR_POSITION sets: the ped keeps its place. */
 frozen?:boolean;
 /** Preserve a scripted pose while frozen and resolve overlap on release. */
 pendingPedPlacement?:PedPlacement;
 /** The final walking association's remaining displacement while it blends out into a route's stand task. */
 routeStop?:{x:number;z:number;remaining:number};
 /** CPhysical::m_pEntityIgnoredCollision (SET_CHAR_USES_COLLISION_CLOSEST_OBJECT_OF_TYPE): the colliders of the one
  * object the ped passes through (a chair it sits on). */
 ignoredColliders?:ReadonlySet<number>;
 knockedFromBike?:{body:RAPIER.RigidBody;reachSquared:number;colliders:ReadonlySet<number>};
 /** bNeverEverTargetThisPed, which SET_CHAR_NEVER_TARGETTED sets: the player's lock-on passes it by. */
 neverTargeted?:boolean;
 /** CREATE_CHAR's authoritative m_nPedType for relationships, groups and damage/death metadata; `pedType` retains
  * the model's peds.ide type, and the host's actor-role flags are kept separately. */
 scriptPedType?:number;
 /** CEntity::m_nAreaCode, which SET_CHAR_AREA_VISIBLE sets: the ped is drawn only in the area it belongs to.
  * CEntity starts in the normal world (0). Only area 13 belongs to every scene. */
 areaCode:number;
 /** The area transition disabled the body. The collider keeps SET_CHAR_COLLISION's own setting. */
 outsideArea?:boolean;
 interiorWander?:{goal?:{x:number;y:number;z:number};retryAt:number};
 /** SET_CHAR_VISIBLE cleared, which is CEntity::bIsVisible inverted. */
 hidden?:boolean;
 /** CPed::m_pLastEntityDamage: whoever last hurt this ped — the player, another ped, or a car that hit it. */
 lastDamagedBy?:{player?:true;ped?:object;car?:WorldCar};
 /** CPed::bDoesntListenToPlayerGroupCommands (LISTEN_TO_PLAYER_GROUP_COMMANDS off): the player's dismissal passes it by. */
 ignoresGroupCommands?:boolean;
 /** CPed::m_nLastWeaponDamage: the weapon of the last hit that took health, -1 until one has. */
 lastWeaponDamage?:number;
 /** The weapon hidden for a scripted cutscene, which is the held model taken out of sight rather than away. */
 weaponHidden?:boolean;
 /** bNoCriticalHits inverted, which SET_CHAR_SUFFERS_CRITICAL_HITS sets: the player's point-blank shot deals
  * its ordinary damage rather than the hundred and fifty CWeapon::FireInstantHit gives it. */
 noCriticalHits?:boolean;
 /** CPed::bHasBulletProofVest (SET_CHAR_BULLETPROOF_VEST): an instant-hit weapon's hit on the torso or the ass does
  * not affect the ped (bulletProofVestStops). */
 bulletProofVest?:boolean;
 /** The CPed bits SET_CHAR_* commands set, each held the way the command gives it rather than inverted:
  * whether the ped may duck, stays in a car being jacked, drops its weapons when it dies, gets out of a car
  * that has landed upside down, bleeds, drowns in water and may be told to leave the player's group. */
 flags?:{notAllowedToDuck?:boolean;stayInCarOnJack?:boolean;doesntDropWeaponsWhenDead?:boolean;targetPriority?:boolean;stayOnBike?:boolean;
  getOutUpsideDownCar?:boolean;bleeding?:boolean;drownsInWater?:boolean;neverLeavesGroup?:boolean;
  canBeShotInVehicle?:boolean;cantBeDraggedOut?:boolean;loadsCollision?:boolean;stayInSamePlace?:boolean;kindaStayInSamePlace?:boolean;deathPickupsPersist?:boolean;
  /** bIgnoreWeaponRange: CTaskSimpleGunControl keeps aiming at a target past the weapon's range. */
  ignoreWeaponRange?:boolean;
  /** bUpperBodyDamageAnimsOnly (SET_CHAR_USES_UPPERBODY_DAMAGE_ANIMS_ONLY): ComputeDamageAnim keeps it on its feet. */
  upperBodyDamageAnimsOnly?:boolean};
 /** CPed::m_nWeaponSkill, and whether the ped has used an entry-exit, which the script sets on it. */
 weaponSkill?:number;
 /** The ranges a script sets on a ped: how far it tells respected friends about what it sees, how near a path
  * node counts as reached, and how far it senses. */
 ranges?:{informFriends?:number;followNodeThreshold?:number;sense?:number};
 /** CPed::m_acquaintance once a script has changed it: how this ped regards each ped type, which outranks the
  * ped.dat table its own type came with. */
 acquaintance?:NativeAcquaintance;
 /** CPhysical::physicalFlags, as SET_CHAR_PROOFS grants them: damage of a kind the ped is proof against
  * never reaches its health, which CPhysical's damage-response routine decides by the weapon's class. */
 proofs?:{bullet:boolean;fire:boolean;explosion:boolean;collision:boolean;melee:boolean};
 /** physicalFlags.bInvulnerable, which SET_CHAR_ONLY_DAMAGED_BY_PLAYER sets: CEventDamage::AffectsPed turns away
  * everyone else's damage but drowning and blasts (npcDamageReaches). */
 onlyDamagedByPlayer?:boolean;
 /** What a script's task is asking of this ped right now, for the two orders that take time: standing still
  * until the task's own time runs out, and turning to a heading at CTaskSimpleAchieveHeading's half rate until
  * it is within that task's tolerance. A browser yaw in radians; seconds for the stand. */
 order?:{kind:'standStill';remaining:number;
  /** Keep the entry target visible to scripts until the seat claim commits. */
  boardingVehicle?:number;
  /** The looped CTaskSimpleStandStill CPed's constructor makes the default task: what a script's ped does with no
   * task of the script's own, which GET_SCRIPT_TASK_STATUS does not count as one. */
  isDefault?:boolean}|{kind:'smartFlee'}|{kind:'achieveHeading';heading:number}
  |{kind:'slideToCoord';x:number;z:number;heading:number;speed:number;remaining:number}
  /** CTaskComplexUseSwatRope: a renderer point for the rope's top (`top` its height), the share of the rope come down,
   * the seconds it has hung and the ground under it once looked up; the rope drawn while it lasts. */
  |{kind:'abseil';x:number;z:number;top:number;share:number;seconds:number;ground?:number}
  /** CTaskComplexGoToPointAndStandStill(Timed): a renderer point, with its origin height (undefined for a point the
   * script put on the ground), eMoveState and radii, and the seconds left of a timed task (Infinity otherwise). */
  |{kind:'goToPoint';x:number;z:number;y?:number;moveState:number;radius:number;moveStateRadius:number;remaining:number;targetSides:number;mapAttractor?:boolean}
  /** CTaskComplexKillPedOnFoot: the retaliation combat held on a foe (undefined for the player) until it dies. */
  |{kind:'killPed';foe?:Pedestrian;remaining:number;exitAmbush?:boolean;roadblockGuard?:boolean;safePauseUntil?:number}
  |ScriptArrestOrder
  /** CTaskSimpleRunNamedAnim: the clip (by its lower-case name) once its block has loaded, and how long it has run. */
  |{kind:'playAnim';clip:string;loop:boolean;hold:boolean;uninterruptable?:boolean;release:boolean;finishFade:boolean;remaining:number;started:boolean;elapsed:number;onClipFinished?:()=>void;cprInitialHealth?:number;
   /** A patrol's clip at a point: the route goes on from the next point when it is over. */
   resume?:Extract<NonNullable<Pedestrian['order']>,{kind:'followRoute'}>}
  /** CTaskComplexEnterCar(…Timed): the car's script handle and seat, the time left before the ped is set in the seat,
   * and CTaskComplexGoToCarDoorAndStandStill's 30 s of seeking the door. */
  |{kind:'enterCar';vehicle:number;seat:'driver'|number;remaining:number;seek:number;moveState:number;waitingSeat?:'driver'|number;doorRoute?:CarDoorRoute;approach?:{point:NativeV3;moveState:number}}
  /** CTaskComplexFollowPointRoute over renderer points (x, z, and the origin height y). */
  |{kind:'followRoute';points:{x:number;y:number;z:number}[];at:number;mode:number;traversals:number;moveState:number;
   anims?:({name:string;file:string}|undefined)[]}
  /** CTaskComplexSeekEntity after a ped (undefined for the player), to within the radius. */
  |{kind:'gotoPed';target?:Pedestrian;radius:number;remaining:number;offset?:{radius:number;angle:number};follow?:boolean;sprint?:boolean;giveUp?:number;footsteps?:NativeFollowFootsteps;
   /** A script object's position (native axes) to seek instead of a ped (TASK_GO_TO_OBJECT). */
   point?:()=>{x:number;y:number;z:number}|undefined}
  /** TASK_DIVE_AND_GET_UP: over when the evasive dive it started is. */
  |{kind:'dive'}
  /** CTaskSimpleDuck for its time: ducked where it stands. */
  |{kind:'duckFor';remaining:number}
  /** CTaskComplexJump after its launch: over once the ped has landed (or climbed). */
  |{kind:'jumping'}
  |{kind:'fallingDown'}
  |{kind:'rolling';clip:string;elapsed:number;ready:boolean}
  |{kind:'sitting';phase:'pre'|'down'|'idle'|'up';time:number;until:number;idleMs:number}
  /** CTaskSimpleGunControl: a renderer point or a ped (the player when neither) to aim at, firing or not. */
  |{kind:'gunAt';point?:{x:number;y:number;z:number};target?:Pedestrian;player:boolean;fire:boolean;remaining:number}
  /** CTaskComplexGoToPointShooting: the go-to point (renderer, with the origin height) and the ped fired at. With
   * `aimOnly` (CTaskComplexGoToPointAiming) the gun is aimed and not fired, at the ped or else at `point` (renderer). */
  |{kind:'goToPointShooting';x:number;z:number;y?:number;moveState:number;radius:number;target?:Pedestrian;player:boolean;aimOnly?:boolean;point?:{x:number;y:number;z:number};
   /** CTaskComplexGoToPointAiming's branch, by the weapon as it starts: 'arm' aims from the arm while walking,
    * 'gunControl' aim-walks with CTaskSimpleGunControl and does not end on arrival, 'walk' only walks. */
   aimBranch?:'arm'|'gunControl'|'walk';remaining?:number}
  /** CTaskComplexSeekEntityAiming: after a ped (undefined for the player): `seek` to `seekRadius`, aiming within
   * `aimRadius`, then `stand` aiming for `remaining` seconds (or until it is `seekRadius` off again). */
  |{kind:'seekAiming';target?:Pedestrian;seekRadius:number;aimRadius:number;phase:'seek'|'stand';remaining:number}
  /** CTaskComplexDestroyCar on a script car: armed or melee, and the subtask it is in. `seek` is CTaskComplexSeekEntity;
   * `attack` is CTaskSimpleGunControl (for `remaining` seconds) or CTaskSimpleFightingControl; `first` is before
   * CreateFirstSubTask has looked at the range. */
  |{kind:'destroyCar';vehicle:number;melee:boolean;phase:'first'|'seek'|'pause'|'attack';remaining:number;
   /** While fighting: the point of the car's collision nearest the ped, which the fists aim at. */
   face?:{x:number;z:number}}
  /** The points in the renderer's terms, the target (its origin height) last when `lastIsTarget`. */
  /** CTaskComplexPartnerChat; an absent partner pointer names CJ. */
  |{kind:'chat';partner?:Pedestrian;task:PartnerChatState;ambient?:true}
  |{kind:'followNodeRoute';target:{x:number;y:number;z:number};points:{x:number;y:number;z:number}[];nodes:PathNode[];at:number;lastIsTarget:boolean;moveState:number;remaining:number;tolerance:number;keepNodesHeadingAway:boolean;pointRadius:number;nextObstacleReplan?:number;corner?:CornerSlowing}
  /** CTaskSimpleSwim to a point (renderer coordinates): the stroke speed through the 0.9 resistance, the steps it has
   * stood out of the water (m_fSwimStopTime) and its swim speed (m_fAnimSpeed, SET_SWIM_SPEED). */
  |{kind:'swim';target:{x:number;y:number;z:number};speed:number;stopTime:number;animSpeed:number;state:SwimState;grounded?:boolean};
 /** A script's TASK_WANDER_STANDARD is the ped's primary task, which no default stand takes over from. */
 scriptWanders?:boolean;
 /** CTaskSimpleTogglePedThreatScanner's settings, carried between walking and riding. */
 threatScanner?:PedThreatScanSettings;
 /** The clip a finished TASK_PLAY_ANIM left held on its last frame (ANIMATION_FREEZE_LAST_FRAME). */
 heldScriptClip?:string;
 /** CTaskComplexSequence: the tasks a script queued, the index of the one running, and whether the whole
  * sequence starts again when the last one ends. The original's array holds eight. */
 sequence?:{orders:ScriptedPedOrder[];at:number;repeat:boolean;
  /** A PERFORM_SEQUENCE_TASK sequence, rather than one task given alone. */
  sequence:boolean};
 /** ePedCreatedBy::PED_MISSION: a ped a script made, which CPed::CanBeDeleted refuses to let the population
  * manager remove until CTheScripts::CleanUpThisPed hands it back. */
 mission?:boolean;
 /** Set while a script's ped waits for the collision under it (see collisionArrived). */
 collisionWait?:{seconds:number;reground:boolean;groundPending?:DeferredScriptGround;
  /** Ground was already resolved before the camera moved away. Wait for the player to return. */
  outsideScene?:boolean};
 /** CPed::m_nFightingStyle and m_nAllowedAttackMoves, which GIVE_MELEE_ATTACK_TO_CHAR sets on a script's ped. */
 fightingStyle?:number;allowedAttackMoves?:number;
 /** bMoneyHasBeenGivenByScript: SET_CHAR_MONEY set m_nMoneyCount, which a script's ped then drops when it dies. */
 moneyByScript?:boolean;
 /** CTaskComplexWander's direction in eighths of a turn, and CPed::m_nRandomSeed. */
 wanderDir:number;seed:number;
 /** Seconds left of CTaskSimpleScratchHead (XPRESSscratch) after the wander got stuck. */
 scratch:number;
 /** CTaskComplexKillPedOnFootMelee's water sequence: seconds left of the fist shake and the 2 s stand after it. */
 taunt?:number;
 /** Where the walker last moved a quarter unit from, and the seconds since (m_AnotherStaticCounter). */
 stuck?:{x:number;z:number;seconds:number};
 /** Before a link that crosses a road: CTaskComplexCrossRoadLookAndAchieveHeading, or with a pedestrian light
  * CTaskComplexObserveTrafficLightsAndAchieveHeading. */
 crossing?:{heading:number;lights:boolean;phase:'heading'|'anim'|'stand'|'reversePause'|'reverseAnim'|'reverseScratch';time:number;standFor:number};
 /** m_nMoneyCount. */
 money:number;
 id:number;deadTime:number; officer:boolean;arrest:number;
 /** PEDSTATE_ARRESTED on a non-player suspect. */
 arrested?:boolean;
 /** CTaskComplexWanderCop's retry time (this.clock) after a pursuit it could not take up. */
 pursuitRetry?:number;retainedPursuitArrest?:boolean;pursuitHitObstacle?:boolean;cullZoneGuard?:boolean;gun?:ReturnType<typeof modelObject>; health:number;armour?:number; actor:Pick<Simulation,'player'>; body:RAPIER.RigidBody; collider:RAPIER.Collider;
 pursuitCarSeek?:{car:Pick<WorldCar,'body'|'disposed'|'boundRadius'>;point:NativeV3;seconds:number;refresh:number;finish?:'face'|'tired'};
 controller:RAPIER.KinematicCharacterController; view:NativeCharacter; target?:PathNode; previousNode?:PathNode;
 /** The decision maker's answer to the last ped this one was about to walk into (event 13). */
 walkIntoDecision?:{ped:Pedestrian;avoid:boolean};
 weapon?:NonNullable<Catalog['weapon']>;gunState?:NpcGunState;aimPoint?:{x:number;y:number;z:number};flash:number;
 /** CCopPed shooting accuracy (street 60, SWAT 68, FBI 76, army 84). */
 gunAccuracy:number;
 /** CPed::m_nWeaponShootingRate: 40, or the CCopPed type's (30 city, 70 SWAT, 60 FBI, 80 army). */
 shootingRate?:number;
 /** CTaskComplexKillPedOnFootArmed: whether the gun-control subtask runs, and the clock of its last attack. */
 gunFight?:{shooting:boolean;lastAttack:number};
 /** CTaskComplexSeekEntity's TASK_COMPLEX_FOLLOW_NODE_ROUTE while it chases something on foot: the planned points, the
  * one it walks to, the target it was planned for and how long ago. */
 seekRoute?:{detourTried?:boolean;progress?:{x:number;z:number;age:number};area:number;feetY:number;radius:number;points:{x:number;y:number;z:number}[];nodes:PathNode[];lastIsTarget:boolean;at:number;target:{x:number;y:number;z:number};age:number};
 down:number; flee:number;fleeFrom?:{x:number;z:number};
 /** The clock at which this ped last started a stare, so one approach does not restart it every frame. */
 staredAt?:number;
 /** The clip the ped fell with (its ANIMATION_IS_FRONT flag picks the get-up) and CPed::bStuckUnderCar. */
 fallClip?:string;stuckUnderCar?:boolean; impulse:{x:number;z:number}; blocked:number;
 /** CTaskComplexWalkRoundBuildingAttempt while it runs (see stepWalkRound). */
 walkRound?:WalkRound;
 /** Temporary CTaskComplexWalkRoundObject, while the original go-to order is suspended. */
 walkRoundObject?:WalkRoundObject;
 /** CTaskComplexSmartFleeEntity from the player (or `from`, another ped): the safe distance and the seconds to the next
  * position check. */
 /** CTaskComplexSmartFleeEntity: `from` a ped, `point` a stopped car, else the player; `safe` ends the flight. */
 fleePlayer?:{safe:number;check:number;from?:Pedestrian;point?:{x:number;z:number};
  tracked?:TrackedFlee;direct?:DirectFlee;shooting?:FleeShooting};
 /** CEventHandlerHistory's current event while the ped answers it: its type, its source ped (the player when
  * undefined) and, for damage, the weapon. */
 event?:{type:number;source?:Pedestrian;vehicleSource?:FleeSourcePosition;playerSource?:boolean;weapon?:number};
 evacuating?:boolean;
 /** Victim's CTaskSimpleStealthKill: the wound clip, then the final clip if its damage is refused. */
 stealth?:{phase:'wound'|'finish';remaining:number};
 /** Street brawl: counts down while this ped fights the player back (EVENT_DAMAGE). */
 retaliate:number;retaliateCooldown:number;
 /** The player came into this gang member's view (it rolls its group's answer once a sighting), and the group set on
  * him (CTaskAllocatorKillThreatsBasic). */
 /** Seconds to the ped's next CPedAcquaintanceScanner scan. */
 acquaintanceScan?:number;turfFoe?:boolean;
 /** CGangWars::TellGangMembersTo(false)'s CTaskComplexKillPedOnFoot at the player, handed to the gangsters there at the time. */
 warFoe?:boolean;
 /** CPed::m_pVehicle can still reference a car after the ped is on foot. */
 lastVehicle?:Pick<WorldCar,'body'|'disposed'|'boundRadius'>|Pick<WorldBoat,'body'|'disposed'>;
  /** A cop who left a police car seat (CPed::m_pVehicle), and the door point it is heading back to. */
  crew?:{unit:object;seat:number;roadblock?:boolean;crouchWhenShooting?:boolean};goTo?:{x:number;z:number;walk:boolean;arrive?:number};
  /** CCopPed: city cops carry a nightstick; SWAT, FBI and Army do not. */
  hasNightstick?:boolean;
  /** CRoadBlocks::GenerateRoadBlockPedsForCar's bCrouchWhenShooting. */
  crouchWhenShooting?:boolean;
  /** CTaskComplexKillCriminal: an idle cop engaging a non-player shooter or attacker. */
  criminalTarget?:Pedestrian;
  wantedByPolice?:boolean;
  criminalsToKill?:Array<Pedestrian|undefined>;
  removalDistanceMultiplier?:number;
  /** CPedIntelligence::m_nDecisionMakerTypeInGroup saved while in a CPedGroup (GangMbr.ped) and restored on leave. */
  decisionMakerInGroup?:number;
  /** Remaining time of a standalone CTaskSimpleDuck event response. */
  duckTimer?:number;
  gunAimPose?:{clip:'handsup'|'handscower';remaining:number};
  /** CTaskComplexTurnToFaceEntityOrCoord from EVENT_SHOT_FIRED (TASK_COMPLEX_TURN_TO_FACE_ENTITY). */
  turnToFace?:{source?:Pedestrian};
  /** CTaskSimpleUseGun PISTOLWHIP swing in progress (CTaskSimpleGunControl RequirePistolWhip). */
  pistolWhip?:{time:number;struck:boolean;duration:number;crouched:boolean;target?:Pedestrian};
  /** bAllowMedicsToReviveMe cleared: a ped the script made (CREATE_CHAR and its kin) keeps it after it is let go. */
  noMedics?:boolean;
  /** CTaskComplexWanderCop::LookForCriminals' answer: the cop seeks the criminal (CTaskComplexSeekEntity, 30 s). */
  chase?:{target:Pedestrian;seconds:number;point:NativeV3;refresh:number;finish?:'face'|'tired'};
  /** The cop wander's 50 ms ScanForStuff timer, the 30 s wait after a criminal was found, and that criminal. */
  copScan:number;criminalsAt:number;lastCriminal?:Pedestrian;
  /** Nightstick beat-down pacing per officer. */
  meleeCooldown:number;
  /** Gun drop already reported for this death. */
  dropped:boolean;
 /** Variant root-motion speeds (animgrp.dat walkcycle via peds.ide), defaulting to `man`. */
 walkSpeed:number;runSpeed:number;sprintSpeed:number;
 /** pedstats.dat damage multipliers for this ped's stat row (1.0/1.0 ordinary). */
 attackMult:number;defendMult:number;
 /** CTaskComplexPolicePursuit::SetWeapon's pick, the nightstick model, and the BBALLBAT combo swing in progress. */
 copWeapon:CopWeapon;stick?:ReturnType<typeof modelObject>;
 fight?:{targetBody:RAPIER.RigidBody;combo:string;clip:string;stage:NpcMeleeMove;time:number;struck:boolean};
 /** pedstats decision maker, flags and heading change rate (degrees per frame), and CTaskComplexReactToGunAimedAt in progress. */
 decisionMaker:number;statFlags:number;headingChange:number;gunReact?:ReactToGunAimedAt;
 /** pedstats.dat temper: 60+ hotheads trade punches, the rest flee. */
 temper:number;
 /** Hit-reaction stagger: a struck ped reels briefly instead of sprinting on
  * (CTaskSimpleHit tasks own locomotion mid-reaction; 0.5 s authored). */
 stagger:number;
 escapeBoarding?:EscapeBoarding;
 /** CTaskComplexOnFire: seconds the latest fire damage keeps the task alive, and the pain line cooldown. */
 onFire:number;onFireSpeech:number;
 /** CTaskComplexEvasiveStep / CTaskComplexEvasiveDiveAndGetUp from CEventPotentialGetRunOver. */
 evade?:{kind:'step'|'dive';phase:'turn'|'move'|'lie'|'getup';time:number;heading:number;avoid:{x:number;z:number};/** The vehicle is the player's. */byPlayer?:boolean;
  /** CTaskSimplePause's time on the ground after the dive (TASK_DIVE_AND_GET_UP's), seconds. */lie?:number};
 /** The response's simpler tasks: hands up, a shaken fist or a turn towards the vehicle. */
 carReact?:{clip?:string;time:number;duration:number;face:{x:number;z:number};turned:boolean;fromFarHorn:boolean};
 /** Bump shove cooldown (CEventPlayerCollisionWithPed complain-and-shove). */
 bumpCooldown:number;
 /** Smoothed locomotion speed toward the gait target (CPed velocity easing). */
 gait:number;
 /** pedgrp.dat gang index for turf party members; civilians stay undefined. */
 gang?:number;
 /** Roster reference for re-spawns (ambient index or gang model name). */
 modelRef:number|string;
 /** Recruited Grove crew: shadows the player and shares their enemies. */
 follow:boolean;
 /** Told to wait (GROUP_CONTROL_BWD): the member stands where it is until told to follow again (where it was told). */
 holdPosition?:{x:number;y:number;z:number};
 /** CPedGroupMembership's member slot (0 to 6), CTaskComplexGangFollower's offset and latch, and what is left of its
  * stand-still and pause. */
 followSlot?:number;followState?:GangFollowerState;followStand?:number;
 /** CTaskComplexFollowLeaderInFormation's 2 s pauses while the player drives more than 10 units off. */
 followPaused?:boolean;
 /** A GangFollower's CTaskSimpleStandStill(500) is running: its end picks the pause or the turn to face a member. */
 followRoll?:boolean;
 /** CTaskComplexTurnToFaceEntityOrCoord(member, 0.5, 0.2) after a stand: the member, or the leader. */
 followFace?:Pedestrian|'leader';
 /** CTaskComplexEnterCarAsPassengerWait: the door of the seat in the player's car the follower runs to. */
 seatTarget?:{x:number;z:number};
 /** Animation id of the last CEventDamage reaction, for the native re-pick. */
 damageAnimId?:number;
 /** Current enemy for crew and brawlers (undefined means the player). */
 foe?:Pedestrian;
  /** Corner dealers hold their post instead of wandering until spooked. */
  loiter:boolean;
  /** CPed::m_nTimeTillWeNeedThisPed in seconds of the update clock: an off-screen ped past 25 units goes after it. */
  neededUntil:number;
  /** The clump alpha (0 to 255): a new ped fades in 16 a frame, a ped marked `fadeOut` fades 8 a frame and goes at 0. */
  alpha:number;fadeOut:boolean;
  /** CPed::bHasBeenPhotographed, which TakePhotograph sets and HAS_CHAR_BEEN_PHOTOGRAPHED takes. */
  photographed?:boolean;
  /** CPed::bCullExtraFarAway: removed only past 65 units, not 54.5. */
  cullExtraFarAway?:boolean;
  /** A script can read its velocity back before the next physics step. */
  scriptVelocity?:{x:number;y:number;z:number};
  /** CTaskSimpleInAir: off the ground the ped falls under CPhysical::ApplyGravity (0.008 units a frame²) with the
   * ped air resistance; `vz` is the vertical speed (m/s), `minVz` the fastest fall, `clip` the fall clip playing
   * (FALL_glide, then FALL_fall past 0.1 units a frame), `seconds` the time in the air. */
  air?:{vz:number;minVz:number;clip?:'fall_glide'|'fall_fall';seconds:number;
   /** A jump's horizontal speed (m/s, renderer frame), carried through the air. */
   h?:{x:number;z:number};
   /** The jump task's forced climb, and an edge without room to stand already met (CTaskSimpleInAir's m_bInvalidClimb). */
   forceClimb?:boolean;invalidClimb?:boolean;fromBike?:boolean};
 /** A clip's root movement for this frame (CTaskSimpleRunAnim's moving shift), taken by the next movement step. */
 animShift?:{x:number;z:number};
  /** CTaskSimpleClimb under a jump task: the climb moves the ped (kinematic) until it stands on top or drops. */
  climb?:NativeClimbTask<ClimbEntity>;
  /** CTaskSimpleLand: the landing clip's remaining seconds (FALL_land, or FALL_collapse after a real fall). */
  landing?:number;
  /** CTaskComplexRoadRage after the driver left his car: turn to face the rammer, then shake a fist (its clip's
   * remaining seconds) before CTaskComplexSeekEntity and the fight. */
  rage?:{phase:'face'|'shake';time:number};
  /** An answer to the player's Y or N: the ped stands facing him for `time`, and answers after `delay`. */
  chat?:{time:number;delay:number;reply:'greet'|'threat';fist:boolean};
  /** What the ped goes on to do once a fall's get-up has stood him up. */
  onStood?:()=>void;
  /** CTaskComplexInvestigateDeadPed: stand a second, run to 2 units from the body, face it, look at it 5 to 7 s,
   * the ROADCROSS gesture, then walk back to where the ped started. */
  investigate?:{phase:'stand'|'go'|'face'|'look'|'signal'|'shocked'|'back';time:number;body:Pedestrian;start:{x:number;z:number};target?:NativeV3;heading?:number;lookMs:number;signalClip?:string};
  disturbance?:{phase:'face'|'seek'|'cross'|'scratch';remaining:number;target:NativeV3;source:FleeSourcePosition;duckUntil:number;
   sample:import('../ped/nativeSoundEvents').SoundQuietEvent;heardAt:number};
  /** A jacked driver stealing his car back (CEventDraggedOutCar's KILL_PED_ON_FOOT answer): a pause or a fist shake at
   * the jacker, then CTaskComplexStealCar's 10 s run at the car (`time` counts each phase down). */
  stealBack?:{phase:'pause'|'face'|'shake'|'go';time:number;car:{position:()=>NativeV3};jacker:FleeSourcePosition;entry?:DriverEntry};
  /** CGangWars' bPartOfAttackWave: a gang war attacker (PED_MISSION, never culled, hostile until released). */
  attackWave?:boolean;
  /** A gang party (CPedGroup): its leader and members; `hangout` on the leader is CTaskComplexGangLeader's subtask
   * (stand 5 s, turn to face a member, or a 0 to 15 s walk that ends the party). */
  party?:{leader:Pedestrian;members:Pedestrian[]};
  partyFollowerSlot?:number;
 /** CPedIntelligence +0x17d/+0x17e: the highest-priority event received since a script last looked (noteEvent). */
 highestEvent?:{type:number;priority:number};
  hangout?:{phase:'stand'|'face'|'wander';time:number;facing?:Pedestrian;signalDelay?:number;scanAt?:number;joinAfter?:number};
  gangLean?:GangLean;
 /** CTaskComplexStareAtPed: the whole party turns on whoever walks up to its leader. */
 stare?:StareState;
  /** A ped the head look-at follows instead of the player (a fellow gang member). */
  lookTarget?:Pedestrian;
  trackedLook?:{task:LookAtTask;position:FleeSourcePosition};
  /** Where the head look-at points instead of the player (a dead ped under investigation). */
  lookAt?:{x:number;y:number;z:number};
    /** CPed::ProcessBuoyancy and CTaskComplexInWater: a street ped in deep water floats at the surface and drowns
   * (the DROWN clip, then death); `until` is the update clock when the clip ends. A drowned body floats higher. */
  drowning?:{until:number};drowned?:boolean;
    /** CTaskSimpleIKLookAt from LookAtInterestingEntities: the head follows the player for 3 to 5 s. */
  look?:LookAtTask;
    /** CTaskComplexUseAttractor: the ped stands at a 2dfx ped attractor (ATM, seat, bus stop, shop window) and runs
   * its use task; `heading` faces the effect's use direction, `phase` is the sub task, `until` its end. */
  attract?:{key:string;type:number;phase:'go'|'wait'|'use'|'presit'|'sit'|'idle'|'up'|'stand';time:number;until:number;heading:number;idleSeconds?:number;instantSit?:boolean;/** A disturbance ends the sit: the stand-up plays out before the ped leaves (MakeAbortable below IMMEDIATE). */leaving?:boolean;
   /** CTaskComplexGoToAttractor: the slot's point (browser space) to walk to, after `startAt` seconds of standing. */
   goal?:{x:number;z:number};slot:number;startAt:number;slideTime?:number;bus?:{car:WorldCar;remaining:number;route?:CarDoorRoute;
    waitingForDoor?:boolean;boarding?:BusBoarding};};
  /** A corner dealer (PED_TYPE_DEALER) for the popcycle's dealer count. */
  dealer:boolean;
  /** NPC brawl chain stage (melee.dat jab/cross/hook cycle for cooldown pacing). */
  fightStage:0|1|2;
}
/** Bounded civilian population on native sidewalk links, sharing the physics world. */
/** Native ped locomotion speeds (m/s) from ped.ifp root motion in the verified
 * depot: WALK_civi 1.725m/1.133s = 1.522, RUN_civi 3.156m/0.733s = 4.304,
 * SPRINT_panic 3.542m/0.6s = 5.903. Replaces authored 1.2/3.7/3.8. */
export const NATIVE_PED_WALK_SPEED = 1.522;
export const NATIVE_PED_RUN_SPEED = 4.304;
export const NATIVE_PED_SPRINT_SPEED = 5.903;
/** CTaskComplexGoToPointAndStandStill blends into idle at eight blend units a second. */
const NODE_ROUTE_STOP_BLEND=8;
export const NATIVE_PLAYER_DEFEND_MULT = 0.4;
/** EVENT_SCRIPT_COMMAND, which the event record passes by. */
const EVENT_SCRIPT_COMMAND=32;
/** GetEventPriority of the events the record keeps (Events/*.h): damage 65, a shot whizzing by 36, a shot heard 35, a
 * quiet sound 8. */
const RECORDED_EVENT_PRIORITY:Readonly<Record<number,number>>={[EVENT.damage]:65,[EVENT.shotFiredWhizzedBy]:36,[EVENT.shotFired]:35,
 [EVENT.seenPanickedPed]:EVENT_PRIORITY[EVENT.seenPanickedPed],
 [EVENT.vehicleOnFire]:EVENT_PRIORITY[EVENT.vehicleOnFire],
 [EVENT.acquaintancePedDislike]:24,[EVENT.soundQuiet]:8,[EVENT.chatPartner]:5,[EVENT.sexyVehicle]:3,
 [EVENT.pedToFlee]:2,[EVENT.pedToChase]:1};
/** AccountForPedDamageStats' cut for a blow between friends (0x10028a18c): a tenth (0x10058cb80), at most 12.5. */
const FRIENDLY_DAMAGE_FACTOR=Math.fround(.1),FRIENDLY_DAMAGE_CAP=12.5;
/** How long a dragged-out driver stays on the ground before his get-up (authored: the stand-up task is unreversed). */
const JACKED_LIE_SECONDS=.6;
/** melee.dat UNARMED range re-exported from the native table (targetRange 10.0
 * is the AI acquisition range). The browser punch uses the 1.6 m strike reach. */
export { NATIVE_UNARMED_RANGE } from './nativeMelee';
/** Authored obstacle slide: rotate the desired direction ±65° while blocked so
 * pedestrians slide around obstacles instead of pushing straight into them. */
export function sidestepDirection(dx:number,dz:number,side:1|-1){const a=side*Math.PI*.36,c=Math.cos(a),s=Math.sin(a);return {x:dx*c-dz*s,z:dx*s+dz*c};}
/** CTaskComplexSmartFleeEntity's defaults: 1,000,000 ms to flee, the threat's position read every 1000 ms and taken
 * once it has moved 1 unit. */
const SMART_FLEE_SECONDS=1000,SMART_FLEE_CHECK_SECONDS=1,SMART_FLEE_TOLERANCE=1;
const DUCK_FOREVER_SECONDS=0xe0ff/1000;
type FleeSourcePosition=()=>NativeV3|undefined;
type NpcCarJacker={ped:Pedestrian;position:FleeSourcePosition;car:WorldCar};
type FleePath={target?:PathNode;previousNode?:PathNode};
type TrackedFlee={position?:FleeSourcePosition;origin:NativeV3;start:NativeV3;duration:number;direction:number;path:FleePath};
type DirectFlee={origin:NativeV3;target:NativeV3;position:FleeSourcePosition;phase:'hop'|'finalHop'|'lookAround'|'tired';remaining:number};
type FleeShooting={source?:Pedestrian;phase:'ready'|'burst'|'recover';remaining:number;shotsLeft:number;warnedVehicle?:ScanVehicle;approachedVehicle?:WorldCar;
 approach?:{vehicle:WorldCar;point:NativeV3;remaining:number;command:{shotsLeft:number}};
 entry?:DriverEntry};
type FleeCar={from:NativeV3;safe:number;vehicle?:FleeSourcePosition};
/** How long a decision maker's kill task lasts (authored; CTaskComplexKillPedOnFoot runs until its target dies). */
const KILL_PED_ON_FOOT_SECONDS=10;
/** CTaskComplexRoadRage's CTaskComplexSeekEntityStandard: 20 s after the rammer. */
const ROAD_RAGE_SEEK_SECONDS=20;
/** FOLLOW_LIMITED's CTaskComplexFollowLeaderInFormation m_Dist. */
const FORMATION_FOLLOW_DISTANCE=10;
/** CTaskComplexWander's CTaskSimpleGoToPoint target radius. */
const WANDER_TARGET_RADIUS=.5;
/** m_AnotherStaticCounter's 30 frames at the PC frame limiter's 30 fps. */
const WANDER_STUCK_SECONDS=1;
/** WEAPON_CANE, the last melee weapon type. */
const WEAPON_LAST_MELEE=15;
/** CTaskSimpleFightingControl's FIGHT_CTRL_MAX_ATTACK_ANGLE_RAD. */
const FIGHT_CTRL_MAX_ATTACK_ANGLE=15*Math.PI/180;
/** CTaskComplexKillPedOnFootMelee creates its seek task with a one-unit approach radius. */
const MELEE_SEEK_REACH=1;
/** CPedDamageResponseCalculator::ComputeWillKillPed (0x4B3210): a blow that leaves under 1 HP kills. */
/** CPhysical's damage response by weapon class (0x5426C0): melee, bullet, explosion and fire each have their
 * proof, and a spray can damages whatever it hits. Collision proof belongs to the brass knuckles, golf club
 * and shovel, which this browser counts as melee, so it guards nothing of its own yet. */
/** Whether a street ped's blow or bullet reaches another ped. CEventDamage::AffectsPed: an invulnerable ped
 * (SET_CHAR_ONLY_DAMAGED_BY_PLAYER) takes nothing but drowning and blasts from anyone else while alive; and
 * CWeapon::DoBulletImpact: a bullet leaves a ped of the shooter's own ped type alone unless that is a civilian. */
export function npcDamageReaches(victim:{onlyDamagedByPlayer?:boolean;bulletProofVest?:boolean;health:number}&Acquainted,shooter:Acquainted,weapon:number,bullet:boolean,piece?:number){
 if(victim.onlyDamagedByPlayer&&weapon!==WEAPON.drowning&&weapon!==WEAPON.explosion&&victim.health>0)return false;
 if(bulletProofVestStops(victim,weapon,piece))return false;
 if(bullet&&sameNonCivilianPedType(victim,shooter))return false;
 return true;
}
export const pedProofedAgainst=(p:{proofs?:{bullet:boolean;fire:boolean;explosion:boolean;collision:boolean;melee:boolean}},kind:DamageKind)=>
 kind==='spray'?false:!!p.proofs?.[kind];
/** CAttractorScanner stand-in (unreversed): how far and how often a wanderer looks for attractors. */
const ATTRACTOR_SCAN_RANGE=3,ATTRACTOR_SCAN_SECONDS=1;
/** CTaskComplexEnterCar's CTaskComplexGoToCarDoorAndStandStill: PEDMOVE_RUN, a 0.5 target radius, slowing to a walk
 * inside 4 units, and giving the door up after 30 s of seeking it. */
const ENTER_CAR_DOOR_RADIUS=.5,ENTER_CAR_SLOW_DOWN_DISTANCE=4;
/** CTaskSimpleGoToPoint's radius in CTaskComplexFollowPointRoute; the seek task's walk inside 2 units of its target
 * (CEntitySeekPosCalculator's move-state radius, taken as the go-to task's). */
const GO_TO_POINT_RADIUS=.5,GO_TO_PED_WALK_DISTANCE=2;
/** CTaskSimpleGunControl's leisure time as CTaskComplexGoToPointAiming makes it: 600000 ms. */
const GUN_CONTROL_AIM_SECONDS=600;
/** CTaskComplexSeekEntityAiming's subtasks: CTaskComplexSeekEntity's 50,000 ms at most, and CTaskSimpleStandStill's
 * 2,000. */
const SEEK_ENTITY_MAX_SECONDS=50,SEEK_AIMING_STAND_SECONDS=2;
/** CTaskComplexChat's sub-tasks run 999999 ms; its lead speaker gives up after fifty silent frames. */
const CHAT_CLIP='idle_chat';
/** CTaskComplexDestroyCarArmed's CTaskSimpleGunControl lasts 5000 ms. The melee task fights inside the car's bound
 * radius and 0.35, and seeks again once the ped is 0.6 past that. */
const DESTROY_CAR_GUN_SECONDS=5,DESTROY_CAR_PAUSE_SECONDS=.1,DESTROY_CAR_MELEE_REACH=.35,DESTROY_CAR_MELEE_SLACK=.6;
/** MAP_Z_LOW_LIMIT: a script point at or below it is on the ground wherever that is. */
const MAP_Z_LOW_LIMIT=-100;
/** Heights above the feet of the stand-in ped hit spheres (see hideNearCamera). */
const HIT_SPHERE_HEIGHTS=[.25,.6,.95,1.3,1.6];
/** What a ped carries into a car and out again as CJ's passenger. */
interface PassengerKeep extends BulletDamageProtection {weapon:Pedestrian['weapon'];health:number;armour?:number;id?:number;pedType?:string;gang?:number;gangClips:boolean;defendMult?:number;noCriticalHits?:boolean;neverTargeted?:boolean;canBeShotInVehicle?:boolean;scorched?:boolean;/** The follower's member slot, kept while it rides. */slot?:number}
export type EscapeDriverKeep=PassengerKeep&Pick<Pedestrian,'decisionMaker'|'totalAmmo'|'wantedByPolice'|'money'>;
/** CTaskComplexWalkRoundBuildingAttempt's state: the route, the point it walks round to (m_targetPos, native) and the
 * ped or player it follows there (m_targetEntity), its move state, and which sub-task runs: the first one (scratch
 * head walking, hit wall running), look about, following the route, or the stand or hit wall it gives up with. */
interface WalkRound {route:WalkRoundBuildingRoute;point:NativeV3;target?:Pedestrian|'player';moveState:number;
 phase:'first'|'look'|'follow'|'abort';clip?:string;time:number;at:number;still:{x:number;z:number;seconds:number}}
interface WalkRoundObject {
 order:PointOrder;collider:number;points:V2[];at:number;speed:number;until:number;
 position:RAPIER.Vector3;rotation:RAPIER.Rotation;pauseUntil?:number;
}
type PointOrder=Extract<NonNullable<Pedestrian['order']>,{kind:'goToPoint'|'followNodeRoute'|'followRoute'}>;
/** CTaskComplexFollowPointRoute's 0.5 target radius, and m_AnotherStaticCounter's 30 frames (at 30 fps) without a
 * quarter unit of progress, after which the walk round gives up. */
const WALK_ROUND_POINT_RADIUS=.5,WALK_ROUND_STILL_SECONDS=1;
/** How far ahead of a ped's centre a step it could not take is checked for the building it walked into. */
const BUILDING_PROBE_REACH=.9;
/** How far under a surface a waiting ped's feet may be and still be set on it when its collision comes in. */
const WAITING_PED_LIFT_LIMIT=1.5;
/** Player-group membership survives script allocators that do not follow the leader; unhandled street members retain their flag. */
function playerGroupMember(world:Pick<WorldPedestrians,'inPlayerGroup'>,ped:Acquainted&{follow?:boolean}){return world.inPlayerGroup?.(ped)??!!ped.follow;}

/** Switching shapes changes the collider's centre height. Keep the actor at the same world position, including
 * when a script has frozen the body and its ordinary movement step cannot lower the collider. */
function setFallenCollider(p:Pedestrian){
 const {x,y,z}=p.actor.player.position,center={x,y:y+PED_FALLEN_PROBE.radius,z};
 p.collider.setShape(PED_FALLEN_PROBE);
 p.body.setTranslation(center,true);p.body.setNextKinematicTranslation(center);p.collider.setTranslation(center);
}

type ScanVehicle=ReturnType<WorldFleet['nativeVehicles']> extends Iterable<{vehicle:infer T}>?T:never;
type GangLean={car:WorldCar;target:Vector3;phase:'approach'|'face'|'in'|'idle'|'out';duration:number;until?:number;leave?:boolean;
 blocked?:{origin:NativeV3;frames:number}};

export class WorldPedestrians {
 private people:Pedestrian[]=[];
 private networkHost=true;
 private networkActive=false;
 private networkWanted=new Set<number>();
 private pendingNetworkPeds=new Set<number>();
 private applyingNetworkDamage=false;
 onNetworkDamage?:(hit:{id:number;damage:number;weapon:number;direction:{x:number;z:number};piece?:number})=>void;
 // A script spawn can mark a new actor as a mission ped after createPed
 // returns. Check eligibility once the population update has finished.
 private readonly newStreetPeds=new Set<Pedestrian>();
 sampleGroundBrightness?:(foot:RAPIER.Vector3,collider:RAPIER.Collider,night:number)=>number|undefined;
 onPavement?:(foot:RAPIER.Vector3,collider:RAPIER.Collider)=>boolean;
 riotsHere?:()=>boolean;
 /** A release invalidates model/weapon loads still preparing the old synchronous native wave. */
 private attackWaveGeneration=0;
 private readonly playerPedScanner=new NativePedScanner<Pedestrian|'player'>();
 /** Cached scan references, filtered with the current death state. Querying never refreshes the scan. */
 deadPedCandidates(observer:Pedestrian|'player'){
  const scanner=observer==='player'?this.playerPedScanner:observer.pedScanner;
  return (scanner?.entities??[]).filter((p):p is Pedestrian|'player'=>p!==undefined&&(p==='player'?this.sim.player.health<=0:p.health<=0)).map(p=>{
   const state=p==='player'?this.sim.player:p.actor.player,q=state.position;
   return {position:{x:q.x,y:-q.z,z:q.y+PED_ORIGIN_HEIGHT},ducking:state.crouched};
  });
 }
 /** Shared nearby-ped snapshots. Full native PEDSTATE/task scheduling and vehicle occupants remain partial. */
 scanVehicles?:()=>Iterable<ScanVehicle>;
 onFleeVehicleThreat?:(vehicle:ScanVehicle,source:Pedestrian)=>void;
 /** FindPlayerCentreOfWorld uses the vehicle origin only when CJ is actually riding. */
 populationVehicleCenter?:()=>NativeV3|undefined;
 private populationCenter(){return this.populationVehicleCenter?.()??this.sim.player.position;}
 private stepPedScanners(cars:Iterable<WorldCar>){
  const candidates:(Pedestrian|'player')[]=[...this.people,'player'];
  let vehicles:ScanVehicle[]|undefined;
  for(const p of this.people){if(p.health>0)p.deathState=undefined;else if(p.deathState!=='dead')p.deathState=p.corpseHitReady||p.view.reactionPlayedOut?'dead':'dying';}
  const state=(p:Pedestrian|'player')=>{const q=p==='player'?this.sim.player.position:p.actor.player.position;return {position:{x:q.x,y:-q.z,z:q.y+PED_ORIGIN_HEIGHT},dead:p==='player'?this.sim.player.health<=0:p.deathState==='dead'};};
  this.playerPedScanner.tick('player',this.sim.player.health>0,true,15,candidates,state);
  for(const p of this.people){if(p.collisionWait||p.networkControlled)continue;const range=p.ranges?.sense??(/^GANG(?:[1-9]|10)$/i.test(pedTypeName(p)??'')?40:15);
   (p.pedScanner??=new NativePedScanner()).tick(p,p.health>0,false,range,candidates,state);
   if(p.health>0)(p.vehicleScanner??=new NativeEntityScanner()).scan(()=>state(p).position,range,
    ()=>vehicles??=[...(this.scanVehicles?.()??cars)],vehicle=>{
     if(vehicle.disposed)return undefined;
     const {x,y,z}=vehicle.car.body.translation();
     return {x,y:-z,z:y};
    });
  }
 }
  /** `shooter` is the ped's id and live position (renderer frame), for the ped's own CAEPedWeaponAudioEntity. */
  onShot?:(from:{x:number;y:number;z:number},to:{x:number;y:number;z:number},weapon:number,hit:boolean,shooter?:{id:string;position:()=>{x:number;y:number;z:number}|undefined})=>void;
  /** NPC instant-hit fire shares the seated-head transfer with player and script drive-by fire. */
  seatedShot?:import('../vehicle/nativeDieInCar').SeatedShot;
  /** A ped's area-effect shot (CWeapon::FireAreaEffect): the weapon, the muzzle and the point aimed at (renderer axes), and
   * the shooter's collider. */
  onAreaShot?:(weapon:number,from:{x:number;y:number;z:number},at:{x:number;y:number;z:number},shooter:number)=>void;
  /** CWeapon::FireProjectile for an NPC rocket launcher (renderer axes and shooter body handle). */
  onProjectileShot?:(weapon:number,from:{x:number;y:number;z:number},direction:{x:number;y:number;z:number},ownerBody:number)=>void;
  /** CCullZones::NoPolice for CTaskComplexKillPedOnFoot's standing-on-entity pistol draw. */
  noPoliceZone?:()=>boolean;
  onCameraFlash?:(at:{x:number;y:number;z:number})=>void;
  /** Landed fist/nightstick blows (combat bank unarmed impact sample). */
  onMeleeHit?:(position:{x:number;y:number;z:number},byPlayer:boolean)=>void;
  /** Dead armed peds drop their gun with leftover rounds (one-shot pickup). */
  onDropWeapon?:(position:{x:number;y:number;z:number},weapon:number,rounds:number,persist?:boolean)=>void;
  /** CPed::CreateDeadPedMoney: the cash a dead ped leaves. */
  /** A script's car by its handle, for CTaskComplexEnterCar: whether it is still there, the renderer point by the
   * door of a seat (a passenger seat of -1 resolves to the nearest usable door for a ped walking up), and setting the ped in. */
  resolveScriptVehicle?:(handle:number)=>{alive():boolean;entity():ScriptVehicleAttackTarget|undefined;seatFor(seat:'driver'|number,from?:{x:number;z:number}):'driver'|number|undefined;/** Where the ped gets in from, for a ped at `from` (a bike is got on from its nearer side). */
  doorPoint(seat:'driver'|number,from:{x:number;z:number}):{x:number;y:number;z:number}|undefined;
  routeToDoor?(from:{x:number;y:number;z:number},door:V2,route?:CarDoorRoute):CarDoorRoute|undefined;
  board(ped:Pedestrian,seat:'driver'|number):boolean}|undefined;
  /** Non-automobile vehicle hit by an ordinary NPC bullet, including incidental targets outside its script task. */
  otherVehicleForBody?:(handle:number)=>ScriptVehicleAttackTarget|undefined;
  prepareBulletImpact?:NpcBulletImpact;
  /** The ped (or the player) a script's handle names, for the tasks that target one. */
  resolveScriptPed?:(handle:number)=>Pedestrian|'player'|undefined;
  /** Script objects can have kinematic bodies and still obstruct a walk through an interior. */
  isScriptObjectCollider?:(handle:number)=>boolean;
  wanderSightObstacle?:(collider:RAPIER.Collider)=>boolean;
  scriptObjectWalkRoundFootprint?:(handle:number,originY:number)=>{box:BoxFootprint;body:number}|undefined;
  resolveScriptArrestRider?:(handle:number)=>ScriptArrestRider|undefined;
  /** CJ's reciprocal PartnerChat task, if he is currently chatting with this ped. */
  playerChat?:(ped:Pedestrian)=>PartnerChatState|undefined;
  /** A script ped's phone comes out (a sequence's TASK_USE_MOBILE_PHONE step). */
  onScriptPhone?:(ped:Pedestrian)=>void;
  onDropMoney?:(position:{x:number;y:number;z:number},amount:number)=>void;
  /** A ped the group button recruited (MakeThisPedJoinOurGroup), for the script's record of the player's group. */
  onRecruit?:(ped:Pedestrian)=>void;
  acceptGroupOrder?:(follow:boolean)=>boolean;
 /** A ped killed by player damage (mission kill tracking; NPC-vs-NPC deaths excluded). */
 /** AE_PED_CRUNCH: a ped killed by a fall hits the ground. */
 onCrunch?:(ped:object,position:{x:number;y:number;z:number})=>void;
 onKill?:(victim:{id:number;officer:boolean;gang?:number;pedType?:string;recruit?:boolean;byPlayer:boolean;byPlayerVehicle?:boolean;
  modelId?:number;chrisCriminal?:boolean},ped?:Pedestrian)=>void;
 /** CTaskSimpleKillPedWithCar's AE_PED_CRUNCH on the striking vehicle. */
 onCarCrunch?:(car:WorldCar)=>void;
 /** CTaskSimpleKillPedWithCar: the player's vehicle killing a ped shakes his pad (time ms, frequency). */
 onPlayerCarKill?:(time:number,frequency:number)=>void;
 /** A car striking a ped: the collision audio's report (car impulse, ped impulse), renderer space. */
 onCarPedCollision?:(car:WorldCar,pedHandle:number,point:{x:number;y:number;z:number},normal:{x:number;y:number;z:number},carImpulse:number,pedImpulse:number)=>void;
 /** CWeather::Rain for the shelter attractors (CTaskComplexWaitForDryWeather). */
 rain?:()=>number;
 /** The prt_smokeII_3_expand puffs CWaterCannon::PushPeds adds around a pushed ped (native position and speed). */
 onWaterCannonSmoke?:(position:{x:number;y:number;z:number},velocity:{x:number;y:number;z:number})=>void;
 /** CWaterCannon::PushPeds and CEventHandler::ComputeWaterCannonResponse: a ped within √5 units of a live section is
  * pushed toward 0.6 of the water's speed (capped at 0.2 a step) and falls (CTaskComplexFallAndGetUp by hit side). */
 waterCannonPush(sections:readonly {point:{x:number;y:number;z:number};speed:{x:number;y:number;z:number}}[]){
  if(!sections.length)return;
  for(const p of this.people){
   if(p.health<=0||p.down>0)continue;
   // CPed::GetPosition is the ped's origin at pelvis height, a unit above the actor's feet.
   const q=p.actor.player.position,pos={x:q.x,y:-q.z,z:q.y+1};
   for(const s of sections){
    const dx=pos.x-s.point.x,dy=pos.y-s.point.y,dz=pos.z-s.point.z;
    if(dx*dx+dy*dy+dz*dz>=CANNON_PUSH_RANGE2)continue;
    const h=p.actor.player.heading,sp=p.actor.player.speed;
    const v=waterCannonPedSpeed({x:(Math.sin(h)*sp+p.impulse.x)/50,y:-(Math.cos(h)*sp+p.impulse.z)/50},s.speed);
    const vx=v.x*50,vz=-v.y*50;
    const clip=(['ko_skid_front','ko_spin_r','ko_skid_back','ko_spin_l'] as const)[browserLocalDirection(h,-s.speed.x,s.speed.y) as 0|1|2|3];
    this.abortCPR(p);
    this.hit(p,vx||1e-6,vz,Math.hypot(vx,vz),clip);
    this.onWaterCannonSmoke?.(pos,{x:v.x*.3,y:v.y*.3,z:0});this.onWaterCannonSmoke?.(pos,{x:-v.x*.3,y:-v.y*.3,z:.5});
    break;
   }
  }
 }
 /** Pain, flee and threat vocals (CAEPedSpeechAudioEntity comments). */
 /** A ped's pain cry: hurt, or (`onFire`) burning. */
 onPain?:(ped:object,position:{x:number;y:number;z:number},onFire?:boolean)=>void;
 onFlee?:(ped:object,position:{x:number;y:number;z:number})=>void;
 onThreat?:(ped:object,position:{x:number;y:number;z:number})=>void;
 /** A ped's friendly line (a reply to the player's Y). */
 onGreet?:(ped:object,position:{x:number;y:number;z:number})=>void;
 /** CPed::PlayFootSteps for a walking, running or sprinting pedestrian (browser position one unit above the feet, like the player's). */
 onFootstep?:(ped:object,position:{x:number;y:number;z:number},move:'walk'|'run'|'sprint',foot:'left'|'right')=>void;
 playerArmed:()=>boolean=()=>false;
 playerEvasiveDive?:()=>boolean;
 playerHasNonMeleeWeapon?:()=>boolean;
 canSpawn:(point:{x:number;y:number;z:number},radius:number)=>boolean=()=>true;
 private catalog?:Catalog;
 get facialTalkClip(){return this.catalog?.animations.factalk;}
 /** The catalog's load, settling on the catalog or on nothing when it failed or the crowd was disposed. */
 private readonly catalogLoad:Promise<Catalog|undefined>;
 private disposed=false;
 private busy=false;
 private initialPopulationPending=true;
 private framesUntilInitialPopulation=5;
 private initialPopulationPass=false;
 private nextCheck=0;
 private nextId=0;
 /** CTimer::m_FrameCounter, for the wander's draws and the player's gang pass. */
 private frame=0;
 /** Seconds since this crowd started, the light clock when no `lightClock` is given. */
 private elapsed=0;
 /** CTimer::m_snTimeInMilliseconds shared with the traffic lights and drivers. */
 lightClock?:()=>number|undefined;
  private cooldown=0;
  private combo=0;
  private lastPunchAt=-10;
  private pendingStrikes:{target:number;heading:number;damage:number;delay:number;ground:boolean;combo:number}[]=[];
  private hits=0;
 /** CGeneral samples for the damage re-pick. A private stream: the engine-wide CRT stream is not shared yet. */
 private damageRandom=new WindowsCrtRandom(1);
 private meleeRandom:()=>number=Math.random;
 private error?:string;
 constructor(private sim:Simulation,private scene:Scene,base:string,private playerView:()=>NativeCharacter|undefined,private law?:WantedSystem){
  this.catalogLoad=openWorldPedestrians(base,!!law).then(c=>{if(this.disposed)return undefined;this.catalog=c;this.installPlayerReactions();return c;}).catch(e=>{this.error=String(e);return undefined;});
 }
 setNetworkAuthority(host:boolean){
  this.networkActive=true;this.networkHost=host;
  if(host)for(const p of this.people){p.networkId=p.id;p.networkControlled=false;}
 }
 networkSnapshot(){
  if(!this.networkHost)return [];
  const at=this.sim.player.position;
  return this.people.filter(p=>{const q=p.actor.player.position,reach=p.mission?420:180;return Math.hypot(q.x-at.x,q.y-at.y,q.z-at.z)<reach;})
   .sort((a,b)=>(b.mission?1:0)-(a.mission?1:0)||(()=>{const p=a.actor.player.position,q=b.actor.player.position;return Math.hypot(p.x-at.x,p.y-at.y,p.z-at.z)-Math.hypot(q.x-at.x,q.y-at.y,q.z-at.z);})()).slice(0,64).map(p=>({id:p.id,model:p.modelRef,x:p.actor.player.position.x,y:p.actor.player.position.y,z:p.actor.player.position.z,
   heading:p.actor.player.heading,speed:p.actor.player.speed,health:p.health,armour:p.armour??0,down:p.down>0,
   reaction:p.view.reactionName,officer:p.officer,gang:p.gang}));
 }
 applyNetworkSnapshot(value:unknown){
  if(this.networkHost||!Array.isArray(value)||!this.catalog)return;
  this.networkActive=true;
  const rows=value.filter((row):row is {id:number;model:number|string;x:number;y:number;z:number;heading:number;speed:number;health:number;armour:number;down:boolean;reaction?:string;officer?:boolean;gang?:number}=>
   !!row&&Number.isSafeInteger(row.id)&&row.id>=0&&(typeof row.model==='string'||Number.isSafeInteger(row.model))&&
   [row.x,row.y,row.z,row.heading,row.speed,row.health,row.armour].every(Number.isFinite));
  this.networkWanted=new Set(rows.map(row=>row.id));
  const used=new Set<Pedestrian>();
  for(const row of rows){
   let ped=this.people.find(p=>p.networkControlled&&p.networkId===row.id);
   if(!ped){
    const at={x:row.x,y:row.y,z:row.z};let best=35;
    for(const candidate of this.people){
     if(used.has(candidate)||candidate.networkControlled||candidate.mission||candidate.modelRef!==row.model)continue;
     const q=candidate.actor.player.position,d=Math.hypot(q.x-at.x,q.y-at.y,q.z-at.z);
     if(d<best){best=d;ped=candidate;}
    }
    if(ped){ped.networkControlled=true;ped.networkId=row.id;}
   }
   if(!ped)ped=this.createNetworkPed(row);
   if(!ped)continue;
   used.add(ped);this.applyNetworkPedState(ped,row);
  }
  // Ambient crowds are host-owned in a room. Removing the guest's locally generated copies also saves
  // low-end machines from running two independent pedestrian populations at once.
  const removed=this.people.filter(p=>!p.mission&&!used.has(p));
  for(const p of removed)this.remove(p);
  if(removed.length)this.people=this.people.filter(p=>!removed.includes(p));
 }
 applyNetworkNpcHit(hit:{id:number;damage:number;weapon:number;direction:{x:number;z:number};piece?:number}){
  const p=this.people.find(candidate=>(candidate.networkId??candidate.id)===hit.id);
  if(!p||p.health<=0)return;
  this.applyingNetworkDamage=true;
  try{this.damageCollider(p.collider.handle,hit.damage,hit.direction,'bullet',{weapon:hit.weapon,piece:hit.piece,byPlayer:true});}
  finally{this.applyingNetworkDamage=false;}
 }
 private createNetworkPed(row:{id:number;model:number|string;x:number;y:number;z:number;heading:number;speed:number;health:number;armour:number;down:boolean;reaction?:string;officer?:boolean;gang?:number}):Pedestrian|undefined{
  const catalog=this.catalog!;
  if(typeof row.model==='number'){
   const source=catalog.models[row.model],speeds=catalog.modelSpeeds[row.model],stats=catalog.modelStats[row.model];
   if(!source)return undefined;
   return this.registerNetworkPed(row,this.createPed({position:{x:row.x,y:row.y,z:row.z},heading:row.heading,source,officer:!!row.officer,
    speeds,stats,modelRef:row.model,gang:row.gang}));
  }
  if(this.pendingNetworkPeds.has(row.id))return undefined;
  this.pendingNetworkPeds.add(row.id);
  void Promise.all([catalog.character(row.model),catalog.characterSpeeds(row.model),catalog.characterStats(row.model)]).then(([source,speeds,stats])=>{
   if(this.disposed||this.networkHost||!this.networkWanted.has(row.id)||this.people.some(p=>p.networkControlled&&p.networkId===row.id))return;
   const ped=this.createPed({position:{x:row.x,y:row.y,z:row.z},heading:row.heading,source,officer:!!row.officer,speeds,stats,modelRef:row.model,gang:row.gang});
   this.registerNetworkPed(row,ped);this.applyNetworkPedState(ped,row);
  }).catch(()=>{}).finally(()=>this.pendingNetworkPeds.delete(row.id));
  return undefined;
 }
 private registerNetworkPed(row:{id:number;model:number|string;x:number;y:number;z:number;heading:number;officer?:boolean;gang?:number},ped:Pedestrian){
  ped.networkId=row.id;ped.networkControlled=true;this.newStreetPeds.delete(ped);return ped;
 }
 private applyNetworkPedState(p:Pedestrian,row:{x:number;y:number;z:number;heading:number;speed:number;health:number;armour:number;down:boolean;reaction?:string}){
  const state=p.actor.player;state.position={x:row.x,y:row.y,z:row.z};state.previous={...state.position};state.heading=row.heading;state.speed=row.speed;
  p.health=row.health;p.armour=row.armour;p.down=row.down?Infinity:0;
  const center=row.down?.3:.9;p.body.setTranslation({x:row.x,y:row.y+center,z:row.z},true);p.body.setNextKinematicTranslation({x:row.x,y:row.y+center,z:row.z});
  p.collider.setTranslation({x:row.x,y:row.y+center,z:row.z});
  if(row.reaction&&row.reaction!==p.view.reactionName&&p.view.hasReaction(row.reaction))p.view.playReaction(row.reaction,row.down?Infinity:undefined);
  else if(!row.reaction&&p.view.reactionName)p.view.clearReaction();
  p.view.update(p.actor,1);
 }
  private reactions(c:Catalog){return {...Object.fromEntries([...new Set(['xpressscratch','idle_tired','flee_lkaround_01','gas_cwr','atm','seat_down','seat_idle','seat_up','drown','fall_glide','fall_fall','fall_land','fall_collapse','ko_skid_back','fighta_1','fighta_2','fighta_3','fighta_g','hita_1','hita_2','hita_3','ko_skid_front','getup_front','getup','hit_front','hit_back','hit_l','hit_r','fucku','arrestgun','handsup','handscower','ev_step','ev_dive','getup_front','gun_butt','gun_butt_crouch','hit_gun_butt','car_rollout_lhs','car_rollout_rhs','bike_fallr','bike_fall_off',...NATIVE_DAMAGE_CLIPS])].filter(n=>c.animations[n]).map(n=>[n,c.animations[n]])),...Object.fromEntries(['kill_knife_ped_damage','kill_knife_ped_die','kill_knife_player'].filter(n=>c.stealth[n]).map(n=>[n,c.stealth[n]])),...c.attractorClips};}
 private reactionOwner?:NativeCharacter;
 /** The player uses KILL_Partial as an upper-body partial and KILL_Knife_Player as a full-body clip. */
 installPlayerReactions(){const view=this.playerView(),c=this.catalog;if(!view||!c||view===this.reactionOwner)return;this.reactionOwner=view;view.installReactions(this.reactions(c));if(c.stealth.kill_partial)view.installReactions({kill_partial:c.stealth.kill_partial},true);}
 /** CPedIntelligence::TestForStealthKill(target,false): a standing, unhurried victim within 2.5 m, facing away. */
 /** The player's stealth-kill victim. CPedIntelligence::TestForStealthKill (reversed) rules out a ped that is floored or
  * under 1 HP, running or sprinting, beyond STEALTH_KILL_RANGE 2.5, facing the player, or on a kill task against him.
  * The victim is m_p3rdPersonMouseTarget with the mouse; Compute3rdPersonMouseTarget is a stub, so the candidate
  * nearest the crosshair ray stands in for it (the nearest one without a ray). */
 stealthTarget(origin:{x:number;y:number;z:number},aim?:{origin:{x:number;y:number;z:number};direction:{x:number;y:number;z:number}}){
  if(!this.catalog?.stealth.kill_knife_ped_die)return undefined;
  // TestForStealthKill refuses a ducking target (bIsDucking).
  const candidates=this.people.filter(p=>p.health>=1&&p.down===0&&p.stealth===undefined&&p.body.isEnabled()&&p.collider.isEnabled()&&
   !p.view.inVehiclePose&&!p.actor.player.crouched&&this.moveState(p)<PEDMOVE.run&&!this.attackingPlayer(p))
   .map(p=>{const q=p.actor.player.position,dx=q.x-origin.x,dz=q.z-origin.z,dy=q.y-origin.y;return {p,dx,dz,d2:dx*dx+dy*dy+dz*dz};})
   .filter(t=>t.d2<=2.5*2.5&&t.dx*Math.sin(t.p.actor.player.heading)+t.dz*Math.cos(t.p.actor.player.heading)>0);
  const off=(p:Pedestrian)=>{if(!aim)return 0;const q=p.actor.player.position,v={x:q.x-aim.origin.x,y:q.y+1-aim.origin.y,z:q.z-aim.origin.z},l=Math.hypot(v.x,v.y,v.z)||1,dl=Math.hypot(aim.direction.x,aim.direction.y,aim.direction.z)||1;return -(v.x*aim.direction.x+v.y*aim.direction.y+v.z*aim.direction.z)/(l*dl);};
  const t=candidates.sort((a,b)=>off(a.p)-off(b.p)||a.d2-b.d2).find(({p})=>{
   const q=p.actor.player.position,root={...q,y:q.y+PED_ORIGIN_HEIGHT};
   p.view.update(p.actor,1);
   const head=p.view.headPosition();
   return (!head||head.y>=root.y)&&meleePathClear(this.sim.world,{...origin,y:origin.y+PED_ORIGIN_HEIGHT},root,this.sim.playerBody,p.body);
  });
  return t&&{id:t.p.id,officer:pedTypeInfo(t.p).officer,handle:t.p.collider.handle,position:{...t.p.actor.player.position},heading:t.p.actor.player.heading};
 }
 /** A ped on a kill task against the player: brawling with him, or a cop's beat-down or arrest. */
 private attackingPlayer(p:Pedestrian){return p.retaliate>0&&!p.foe||!!p.fight||p.arrest>0;}
 /** A default decision maker as the files load it, for a script's copy. */
 defaultDecisionMaker(index:number){return this.catalog?.decisionMakers[index];}
 decisionMakerFile(name:string){return this.catalog?.decisionMakerFile(name);}
 /** CDecisionMakerTypes::MakeDecision for a ped on foot by its pedstats decision maker, or undefined when the decision
  * files are not published (the caller keeps its authored answer). */
 private decide(p:Pedestrian,event:number,relationship:Relationship,random=()=>this.damageRandom.next()/32768){
  // A decision maker a script built itself answers before the ones the files carry, which is what wearing it
  // means; CDecisionMakerTypes holds both in the one table.
  const dm=this.scriptDecisionMaker?.(p.decisionMaker)??this.catalog?.decisionMakers?.[p.decisionMaker];
  return dm?makeDecision(dm,event,relationship,false,random):this.scriptDecisionFallback?.(p.decisionMaker,event,relationship);
 }
 /** The decision column for an event `source` raised (the player when undefined). The Families respect the player: the
  * script sets that relationship, which ComputeEventSourceType reads (authored; see nativeDecisionMaker). */
 private relationshipTo(p:Acquainted&{gang?:number},source?:Acquainted){
  // A relationship a script set on this ped answers first: CPed's own acquaintance table is consulted before
  // the one its ped type came with. Respect and like are a friend, dislike and hate a threat, and a type in
  // no list at all falls back to the table from ped.dat.
  const type=pedTypeName(p),sourceType=source&&pedTypeName(source);
  const table=p.acquaintance??(type&&this.editedTypes?.has(type)?this.typeTables?.get(type):undefined);
  const own=table&&nativePedType(source?sourceType:'PLAYER1');
  if(table&&own!==undefined){
   const id=table.idFor(own);
   if(id===ACQUAINTANCE_RESPECT||id===ACQUAINTANCE_LIKE)return RELATIONSHIP.friend;
   if(id===ACQUAINTANCE_DISLIKE||id===ACQUAINTANCE_HATE)return RELATIONSHIP.threat;
   if(id===ACQUAINTANCE_IGNORE)return RELATIONSHIP.neutral;
  }
  if(!source&&p.gang===1)return RELATIONSHIP.friend;
  return sourceRelationship(this.catalog?.acquaintances,type,source?sourceType:'PLAYER');
 }
 driverGunshotRelationship(pedType:string|undefined,shot:HeardGunshot){
  return this.relationshipTo({pedType},shot.byPlayer?undefined:{pedType:shot.sourcePedType});
 }
 driverThreatRelationship(pedType:string|undefined,source:Pedestrian){return this.relationshipTo({pedType},source);}
 seatedDamageRelationship(victim:Acquainted,attacker?:Acquainted){return this.relationshipTo(victim,attacker);}
 /** CEventDamage::AffectsPed for a street ped's blow on the player: none from the player's own group (his recruits)
  * short of an explosion, and none from a Grove Street Families member (PED_TYPE_GANG2) with a grenade or anything
  * above it unless his kill task is on the player. */
 private damagesPlayer(p:Pedestrian,weapon:number){
  return npcPedCanDamagePlayer(p,weapon,{sameGroup:playerGroupMember(this,p),killTaskTargetsPlayer:p.retaliate>0&&!p.foe});
 }
 /** Whether the response to the ped's current event still runs. */
 /** Whether the ped is still carrying out its current event's response: a fight, a flee, the gun-aimed-at reaction,
  * or the evasive step/dive and hands-up of CEventPotentialGetRunOver (priority 51, above an aimed gun's 50). */
 /** CPedGroupMembership::RemoveMember only frees the slot: a member fighting an enemy keeps that kill task (it never
  * turns on the player), and one with no enemy left stops fighting. */
 private leaveGroup(p:Pedestrian){
  p.follow=false;p.holdPosition=undefined;p.followSlot=undefined;p.followState=undefined;p.followStand=undefined;p.followPaused=undefined;p.followRoll=undefined;p.followFace=undefined;p.seatTarget=undefined;this.rejoinWander(p);
  if(!(p.retaliate>0&&p.foe&&p.foe.health>0&&this.people.includes(p.foe))){p.foe=undefined;p.retaliate=0;p.fight=undefined;}
 }
 /** A fresh CTaskComplexWander resets its nodes and picks the next from where the ped stands (TaskComplexWander.cpp:
  * 124-131, 223-227): a ped let go after following, a script's task or a warp walks on from the nearest node, not
  * toward one left wherever it was taken from. */
 private rejoinWander(p:Pedestrian){
  if(p.interiorWander){p.interiorWander={retryAt:0};return;}
  const q=p.actor.player.position,target=p.target;
  if(target&&Math.hypot(target.position[0]-q.x,-target.position[1]-q.z)<=20)return;
  const n=this.nearestNode(q);if(n){p.target=n;p.previousNode=undefined;}
 }
 scriptDecisionFallback?:(slot:number,event:number,relationship:Relationship)=>number|undefined;
 /** Mission types can be hostile without belonging to a street gang. The ped
  * scanner already returns nearby actors in distance order. Leave explicit
  * orders alone, including the sequences that position the two sides. */
 private scanMissionEnemies(p:Pedestrian,dt:number){
  if(p.follow||p.retaliate>0||p.flee>0||this.hasScriptTask(p)||!allowsScriptThreatScan(p.threatScanner,false,false))return;
  p.acquaintanceScan=(p.acquaintanceScan??0)-dt;
  if(p.acquaintanceScan>0)return;
  p.acquaintanceScan=ACQUAINTANCE_SCAN_SECONDS;
  const hate=(p.acquaintance??this.pedTypeTable(pedTypeName(p))).get(ACQUAINTANCE_HATE);
  if(!hate)return;
  const state=p.actor.player;
  for(const candidate of p.pedScanner?.entities??[]){
   if(!candidate||candidate===p)continue;
   const foe=candidate==='player'?undefined:candidate;
   const type=foe?nativePedType(pedTypeName(foe)):PED_TYPE_PLAYER1;
   if(type===undefined||!(hate&(1<<type))||(foe?foe.health:this.sim.player.health)<=0)continue;
   if(foe&&(this.sameScriptGroup?.(p,foe)||p.party&&p.party===foe.party))continue;
   const q=foe?foe.actor.player.position:this.sim.player.position;
   if(!this.seesForAcquaintance(p,state.heading,Math.hypot(q.x-state.position.x,q.z-state.position.z),foe))continue;
   const task=this.scriptDecisionMaker?.(p.decisionMaker)
    ?this.decide(p,EVENT.acquaintancePedHate,RELATIONSHIP.threat)
    :this.scriptDecisionFallback?.(p.decisionMaker,EVENT.acquaintancePedHate,RELATIONSHIP.threat);
   if(task===TASK.killPedOnFoot)this.killPedOnFoot(p,foe,EVENT.acquaintancePedHate);
   p.acquaintanceScan=ACQUAINTANCE_RAISED_SCAN_SECONDS;
   return;
  }
 }
 /** CPedAcquaintanceScanner::FindClosestAcquaintance's tests for the player as the candidate (iOS 0x1003566e8): within the
  * scanner's radius (a gang ped's seeing range, 40) and its 40-unit cap; in front (dot > ms_fThresholdDotProduct, 0),
  * unless either is in a vehicle; and a line clear of buildings and objects from 0.75 above the ped's origin to 0.75
  * above his (a unit lower while he ducks). The lighting test, which lets a badly lit player be seen only close in, is not made (no ped lighting here). */
 /** Line-of-sight acquaintance check to another ped or the player (`target === undefined`). */
 private seesForAcquaintance(p:Pedestrian,heading:number,distance:number,target?:Pedestrian){
  if(!target&&this.law?.native.everybodyBackOff)return false;
  const maxRange=p.ranges?.sense??(/^GANG(?:[1-9]|10)$/i.test(pedTypeName(p)??'')?GANG_SEEING_RANGE:PED_SEEING_RANGE);
  if(distance>Math.min(maxRange,GANG_SEEING_RANGE))return false;
  const q=p.actor.player.position,t=target?target.actor.player.position:this.sim.player.position;
  const targetOnFoot=target?true:this.sim.playerCollider.isEnabled()&&this.sim.playerBody.isEnabled();
  if(targetOnFoot&&(t.x-q.x)*Math.sin(heading)+(t.z-q.z)*Math.cos(heading)<=0)return false;
  const crouched=target?target.actor.player.crouched:this.sim.player.crouched;
  // From the ped's origin (a unit above its feet) + 0.75 to the target's, a unit lower while he ducks.
  const from={x:q.x,y:q.y+PED_ORIGIN_HEIGHT+ACQUAINTANCE_EYE_HEIGHT,z:q.z},to={x:t.x,y:t.y+PED_ORIGIN_HEIGHT+ACQUAINTANCE_EYE_HEIGHT-(crouched?1:0),z:t.z};
  const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,length=Math.hypot(dx,dy,dz);
  return length<1e-3||!this.sim.world.castRay(new RAPIER.Ray(from,{x:dx/length,y:dy/length,z:dz/length}),length,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
 }
 /** CGroupEventHandler::IsKillTaskAppropriate (0x5F7A60): true if the attacker uses melee or ANY living member of the
  * group holds a gun (not melee). */
 private partyKillAppropriate(party:NonNullable<Pedestrian['party']>,attackerHoldsGun:boolean){
  if(!attackerHoldsGun)return true;
  return party.members.some(m=>m.health>0&&this.holdsGun(m));
 }
 /** CEventEditableResponse::InformGroup -> CGroupEventHandler for a gang party member wearing GangMbr.ped. Returns
  * true when the group decision maker handled (or intentionally ignored, e.g. friend) the event. */
 private informPartyEvent(p:Pedestrian,event:number,relationship:Relationship,source:Pedestrian|undefined,attackerHoldsGun:boolean){
  const party=p.party;if(!party||p.follow)return false;
  const dm=this.scriptDecisionMaker?.(p.decisionMaker)??this.catalog?.decisionMakers[p.decisionMaker];
  if(!dm)return false;
  if(!wantsInformGroup(dm,event,relationship,false,()=>this.damageRandom.next()/32768))return false;
  // CGroupEventHandler: friendly events with 0% on GangMbr.ped never reach InformGroup; hostile/player ones rally the
  // whole party via ComputeKillThreatsBasicResponse or ComputeFleePedResponse.
  const fight=this.partyKillAppropriate(party,attackerHoldsGun);
  for(const m of party.members){
   if(m.health<=0||m.down>0||m.officer||m.follow)continue;
   if(source&&m===source)continue;
   m.event={type:event,source};
   if(fight)this.killPedOnFoot(m,source,event);
   else this.fleeFromPlayer(m,60,source);
  }
  return true;
 }
 private answering(p:Pedestrian){return p.retaliate>0||p.flee>0||!!p.gunReact||!!p.evade||!!p.carReact||!!p.duckTimer||!!p.gunAimPose||!!p.turnToFace||!!p.investigate||!!p.disturbance;}
 /** Whether an event of `type` from `source` (the player when undefined) displaces the one the ped answers. */
 private takesPriority(p:Pedestrian,type:number,source?:Pedestrian){return takesPriorityOverCurrentEvent(p.event&&this.answering(p)?p.event:undefined,type,source);}
 /** CPed::GiveWeaponAtStartOfFight (0x5E8AB0): unarmed non-mission gangsters, dealers, criminals and prostitutes may
  * draw a pistol or knife by m_nRandomSeed % 1024. */
 private giveStartOfFightWeapon(p:Pedestrian){
  if(!p.mission&&!p.officer&&!p.weapon&&p.weaponType===undefined){
   const w=weaponAtStartOfFight(pedTypeName(p),p.seed);
   if(w!==undefined)this.giveWeapon(p,w,50);
  }
 }
 /** CTaskComplexKillPedOnFoot::CreateFirstSubTask (0x62B591): when the player stands still on a vehicle/entity within
  * 5 units (or in a no-police cull zone), a non-mission gangster or cop draws a pistol (1000 rounds). */
 private checkStandingOnEntityPistol(p:Pedestrian,source?:Pedestrian){
  if(source||p.mission||(!p.officer&&p.gang===undefined))return;
  if(this.sim.player.speed>=.1)return;
  const q=p.actor.player.position,pl=this.sim.player.position,dist=Math.hypot(pl.x-q.x,pl.y-q.y,pl.z-q.z);
  if(!(this.noPoliceZone?.()||this.sim.playerStandingOnEntity&&dist<5))return;
  if(p.officer){p.copWeapon='pistol';return;}
  if(!this.holdsGun(p))this.giveWeapon(p,WEAPON.pistol,1000);
 }
 /** A kill task on `source` (the player when undefined): CTaskComplexKillPedOnFoot's ControlSubTask is a stub, so the
  * ped fights for KILL_PED_ON_FOOT_SECONDS (authored). */
 private killPedOnFoot(p:Pedestrian,source?:Pedestrian,eventType?:number){
  if(p.retaliate<=0)this.giveStartOfFightWeapon(p);
  this.checkStandingOnEntityPistol(p,source);
  if(eventType!==undefined)p.event={type:eventType,source};
  else if(!p.event)p.event={type:EVENT.damage,source};
  if(p.duckTimer!==undefined){p.duckTimer=undefined;p.actor.player.crouched=false;}
  p.retaliate=Math.max(p.retaliate,KILL_PED_ON_FOOT_SECONDS);p.flee=0;p.fleePlayer=undefined;p.turnToFace=undefined;p.foe=source;}
 /** CEventHandler::ComputePersonalityResponseToDamage (0x4BF9B0) for weapon damage from `source` (the player when
  * undefined). Returns false when the decision files are missing. */
 private damageResponse(p:Pedestrian,weapon:number,source?:Pedestrian){
  if(p.health<=0)return true;
  if(p.officer){
   if(source&&!this.activePursuitArrest(p)&&!p.goTo&&!p.arrest){
    // An active KillCriminal task handles damage through MakeAbortable, not its initial decision.
    // Cop.ped row 9 starts that task only for a threat or neutral source.
    const task=p.criminalTarget&&p.criminalTarget.health>0?TASK.killCriminal:
     this.decide(p,EVENT.damage,this.relationshipTo(p,source));
    if(task===undefined||task===TASK.killCriminal)this.respondToCopCriminalTask(p,source,EVENT.damage,weapon);
   }
   return true;
  }
  // ComputeDamageResponse keeps the running CTaskComplexKillPedOnFoot for a repeat of the damage event, and that task
  // never times out: every blow the attacker lands while the ped fights him renews the authored fight window.
  if(p.event?.type===EVENT.damage&&p.retaliate>0&&p.foe===source){p.retaliate=Math.max(p.retaliate,KILL_PED_ON_FOOT_SECONDS);return true;}
  if(!this.takesPriority(p,EVENT.damage,source))return true;
  const relationship=this.relationshipTo(p,source);
  const attackerHoldsGun=source?this.hasActiveNonMeleeWeapon(source):!!this.playerHasNonMeleeWeapon?.();
  if(this.informPartyEvent(p,EVENT.damage,relationship,source,attackerHoldsGun))return true;
  const task=this.decide(p,EVENT.damage,relationship);if(task===undefined)return false;
  p.event={type:EVENT.damage,source,weapon,playerSource:!source};
  const fleeDamage=()=>{if(p.wantedByPolice&&source&&pedTypeInfo(source).officer)this.startFleeShooting(p,source);else this.fleeFromAttacker(p,source,false);};
  switch(task){
   case TASK.killPedOnFoot:
    // IsKillTaskAppropriate: melee against melee, or a gun against anything.
    if(isKillTaskAppropriate({createdByMission:!!p.mission,holdsGun:this.hasActiveNonMeleeWeapon(p),attackerHoldsGun}))this.killPedOnFoot(p,source,EVENT.damage);else fleeDamage();break;
   // ComputePersonalityResponseToDamage (0x4BFDD7): on foot this is KillPedOnFoot outright, with no appropriateness test.
   case TASK.carDriveMissionKillPed:this.killPedOnFoot(p,source,EVENT.damage);break;
   case TASK.killPedOnFootStealth:this.killPedOnFoot(p,source,EVENT.damage);break;
   // SmartFleeEntity says CTX_GLOBAL_RUN_FROM_FIGHT first (speech unavailable), then both decisions flee without screaming.
   case TASK.smartFleeEntity:case TASK.fleeEntity:fleeDamage();break;
   case TASK.fleeAnyMeans:case TASK.carDriveMissionFleeScene:this.startFleeShooting(p,source);break;
   case TASK.duck:case TASK.duckForever:
    if(p.order?.kind==='duckFor')break;
    this.startStandaloneDuck(p,task===TASK.duckForever?DUCK_FOREVER_SECONDS:
     p.duckTimer??(2000+Math.floor(this.damageRandom.next()*3000/32768))/1000);
    break;
  }
  return true;
 }
 private startStandaloneDuck(p:Pedestrian,seconds:number){
  p.flee=0;p.fleePlayer=undefined;p.retaliate=0;p.turnToFace=undefined;
  p.duckTimer=seconds;p.actor.player.crouched=true;
 }
 private fleeFromAttacker(p:Pedestrian,attacker:Pedestrian|undefined,scream:boolean){
  p.retaliate=0;
  if(attacker)this.startTrackedPedFlee(p,attacker,60);
  else this.startTrackedPlayerFlee(p,60);
  if(scream)this.onFlee?.(p,{...p.actor.player.position});
 }
 /** The on-foot FleeAnyMeans subtask keeps smart flee active while an arm-aimable gun fires a separate burst. */
 private startFleeShooting(p:Pedestrian,source?:Pedestrian){
  this.fleeFromAttacker(p,source,false);
  if(p.fleePlayer)p.fleePlayer.shooting={source,phase:'ready',remaining:0,shotsLeft:0};
 }
 private stepFleeShooting(p:Pedestrian,shooting:FleeShooting,dt:number){
  if(shooting.phase==='burst'){
   shooting.remaining-=dt;
   if(shooting.remaining>0)return;
   shooting.phase='recover';shooting.remaining=4;
   return;
  }
  if(shooting.phase==='recover'){
   shooting.remaining-=dt;
   if(shooting.remaining>0)return;
   shooting.phase='ready';
  }
  if(!p.weapon||!p.gunState||p.gunState.reload>0||p.totalAmmo===0||!hasWeaponFlag(p.weapon.info,WEAPON_FLAG.aimWithArm))return;
  shooting.phase='burst';shooting.remaining=4;
 }
 private canApproachFleeVehicle(p:Pedestrian){
  return !p.frozen&&!p.order&&!p.air&&p.landing===undefined&&!p.view.gettingHit&&!p.evade&&!p.carReact
   &&!p.gunReact&&!p.attract&&p.stagger<=0&&p.down===0&&p.onFire<=0&&!p.officer;
 }
 /** The host owns the driver seat and rechecks it immediately before the pedestrian is removed. */
 fleeDriverDoor?:(car:WorldCar,ped:Pedestrian)=>NativeV3|undefined;
 fleeDriverEntryAnchor?:(car:WorldCar,multiplier:number)=>NativeV3|undefined;
 fleeDriverEntryClear?:(car:WorldCar,ped:Pedestrian)=>boolean;
 fleeDriverEntryClips?:(car:WorldCar,doorHeightAbovePed:number)=>Promise<NonNullable<EscapeBoarding['clips']>>;
 fleeDriverInSeat?:(car:WorldCar)=>boolean;
 dragFleeDriverVictim?:(car:WorldCar,ped:Pedestrian)=>undefined|(()=>boolean);
 boardFleeDriver?:(car:WorldCar,ped:Pedestrian)=>boolean;
 private readonly escapeDriverDoorUsers=new WeakMap<WorldCar,Pedestrian>();
 escapeDriverDoorInUse(car:WorldCar){return this.escapeDriverDoorUsers.has(car);}
 private warnFleeVehicleOccupants(p:Pedestrian,shooting:FleeShooting){
  const vehicle=p.vehicleScanner?.entities[0];
  if(!vehicle||vehicle.disposed){shooting.warnedVehicle=undefined;shooting.approachedVehicle=undefined;return;}
  const {position,heading}=p.actor.player,threat=shooting.source?.actor.player.position??this.sim.player.position;
  const distanceSquared=(position.x-threat.x)**2+(position.y-threat.y)**2+(position.z-threat.z)**2;
  const at=vehicle.car.body.translation();
  if(distanceSquared<=20**2||(at.x-position.x)*Math.sin(heading)+(at.z-position.z)*Math.cos(heading)<=0){
   shooting.warnedVehicle=undefined;return;
  }
  // The attacking parent emits VehicleDamageWeapon before requesting a leisure abort, even without a usable gun.
  if(shooting.warnedVehicle!==vehicle){
   shooting.warnedVehicle=vehicle;
   this.onFleeVehicleThreat?.(vehicle,p);
  }
  // Hand off only from interruptible locomotion; scripted orders and hit/collision reactions still own the ped.
  if(vehicle instanceof WorldCar&&vehicle.assets.vehicle.type==='car'&&shooting.approachedVehicle!==vehicle&&!vehicle.disposed&&!vehicle.wrecked
   &&this.canApproachFleeVehicle(p)){
   const info=p.weapon?.info;
   // The non-arm gun-control child needs its own movement/finish semantics; keep the on-foot task for now.
   if(info&&!hasWeaponFlag(info,WEAPON_FLAG.aimWithArm)&&hasWeaponFlag(info,WEAPON_FLAG.canAim)
    &&(info.fire==='instant'||info.fire==='area'))return;
   shooting.approachedVehicle=vehicle;
   const hasGunTask=shooting.phase==='burst'||shooting.shotsLeft>0||!!p.gunState?.active;
   shooting.approach={vehicle,point:{...at},remaining:CAR_DOOR_SEEK_SECONDS,command:{shotsLeft:hasGunTask?0:3}};
   shooting.shotsLeft=0;
  }
 }
 private stepFleeVehicleApproach(p:Pedestrian,shooting:FleeShooting,dt:number){
  if(!shooting.approach)this.warnFleeVehicleOccupants(p,shooting);
  const approach=shooting.approach;
  if(!approach)return;
  const {vehicle,point}=approach,q=p.actor.player.position;
  const distance=Math.hypot(point.x-q.x,point.z-q.z),originY=q.y+PED_ORIGIN_HEIGHT;
  // Stop outside the solid car when its current body still covers the original goal.
  const at=vehicle.disposed?undefined:vehicle.car.body.translation();
  const arrived=!!at&&(goToPointArrived(distance,point.y-originY,.5,p.gait*dt)||
   Math.hypot(at.x-point.x,at.z-point.z)<.5&&Math.abs(at.y-originY)<2&&distance<vehicle.assets.collision.bounds.radius+.35);
  if(!at||vehicle.wrecked||!this.canApproachFleeVehicle(p)||(approach.remaining-=dt)<=0||arrived){
   shooting.approach=undefined;
   shooting.phase='ready';
   if(arrived&&!p.mission&&!p.follow&&!p.crew&&this.fleeDriverDoor?.(vehicle,p))shooting.entry={vehicle,remaining:10};
   return;
  }
  return {approach,speed:distance>=2?p.runSpeed:p.walkSpeed};
 }
 private stepDriverEntry(p:Pedestrian,entry:DriverEntry,dt:number,cars:Iterable<WorldCar>){
  const {vehicle}=entry,q=p.actor.player.position;
  const point=this.canApproachFleeVehicle(p)?this.fleeDriverDoor?.(vehicle,p):undefined;
  if(!point||(entry.remaining-=dt)<=0||!carDoorInRange(q,vehicle.car.body.translation())){
   this.cancelEscapeBoarding(p);return;
  }
  if(p.escapeBoarding)return this.stepEscapeBoarding(p,p.escapeBoarding,dt);
  const distance=Math.hypot(point.x-q.x,point.z-q.z);
  const reached=carDoorApproach(distance,point.y-q.y-PED_ORIGIN_HEIGHT,p.gait*dt);
  if(reached==='missed')return;
  if(reached==='reached'){
   if(!this.playerCarEntry?.isSeatDoorInUse(vehicle,'driver')&&!this.escapeDriverDoorInUse(vehicle)&&
    vehicle.canStepOut()&&this.fleeDriverEntryClear?.(vehicle,p)){
    this.startEscapeBoarding(p,entry,point.y-q.y-PED_ORIGIN_HEIGHT);
   }
   return {speed:0,x:0,z:0};
  }
  entry.route=this.carDoorRoute(vehicle,q,point,entry.route);
  const goal=entry.route?.points[entry.route.at]??point;
  return {...this.roundCarsFrom(q,goal,cars,vehicle),speed:distance>=2?p.runSpeed:p.walkSpeed};
 }
 private startEscapeBoarding(p:Pedestrian,entry:DriverEntry,height:number){
  const car=entry.vehicle,load=this.fleeDriverEntryClips;
  if(!load)return;
  const task:EscapeBoarding={car,entry,time:0};
  p.gait=0;p.escapeBoarding=task;this.escapeDriverDoorUsers.set(car,p);
  const fail=(error:unknown)=>{
   if(p.escapeBoarding!==task)return;
   console.warn('Escape driver entry could not start:',error);
   this.cancelEscapeBoarding(p);
  };
  void load(car,height).then(clips=>{
   if(p.escapeBoarding!==task)return;
   if(!clips.getIn){fail('Missing left-front entry animation');return;}
   for(const clip of Object.values(clips)){
    if(!clip)continue;
    p.view.installVehicleClips({[clip.key]:clip.clip});
    if(!p.view.hasVehicleClip(clip.key)){fail('Incompatible left-front entry animation');return;}
   }
   task.clips=clips;
   if(clips.align)task.phase='align';
   else this.openEscapeDoor(p,task);
  }).catch(fail);
 }
 private openEscapeDoor(p:Pedestrian,task:EscapeBoarding){
  const {car,clips}=task,door=DOOR.leftFront;
  if(car.speed2D()>.1){this.fallFromEscapeDoor(p,task);return;}
  task.time=0;
  if(!car.doorMissing(door)&&!car.doorFullyOpen(door)){
   if(car.animGroup.special&VEHICLE_ANIM_SPECIAL.noOpenDoor)car.openDoor(door,1);
   else if(car.assets.handling.values.animationGroup!==ANIM_GROUP.conv||this.fleeDriverInSeat?.(car)){
    if(clips?.open){task.phase='open';return;}
    car.openDoor(door,1);
   }
  }
  this.afterEscapeDoorOpen(p,task);
 }
 private afterEscapeDoorOpen(p:Pedestrian,task:EscapeBoarding){
  task.time=0;
  if(!this.fleeDriverInSeat?.(task.car)){task.phase='getIn';return;}
  const leaving=task.clips?.pullout&&this.dragFleeDriverVictim?.(task.car,p);
  if(!leaving){this.cancelEscapeBoarding(p);return;}
  task.phase='pullout';task.victimLeaving=leaving;
 }
 private stepEscapeBoarding(p:Pedestrian,task:EscapeBoarding,dt:number){
  const {car,phase,clips}=task,door=DOOR.leftFront;
  const idle={speed:0,x:0,z:0};
  if(phase!=='align'&&phase!=='open'&&!car.canStepOut()){this.cancelEscapeBoarding(p);return;}
  const clip=phase&&clips?.[phase];
  if(!clip)return idle;
  task.time=Math.min(clip.clip.duration,task.time+dt);
  if(phase==='open'||phase==='closeInside')car.animatePedDoor(door,phase,task.time,clip.group,level=>this.emitDoorSound(p,level));
  if(task.time<clip.clip.duration)return idle;
  if(phase==='align'){this.openEscapeDoor(p,task);return idle;}
  if(phase==='open'){
   if(car.speed2D()>.1){this.fallFromEscapeDoor(p,task);return;}
   car.openDoor(door,1);this.afterEscapeDoorOpen(p,task);return idle;
  }
  if(phase==='pullout'){
   if(!task.victimLeaving?.()){task.phase='getIn';task.time=0;}
   return idle;
  }
  if(phase==='getIn'&&!car.doorMissing(door)&&!car.doors[door].closed&&!(car.animGroup.special&VEHICLE_ANIM_SPECIAL.noCloseAfterIn)&&clips?.closeInside){
   task.phase='closeInside';task.time=0;return idle;
  }
  if(!car.doorMissing(door))car.openDoor(door,0);
  const boarded=this.boardFleeDriver?.(car,p);
  this.cancelEscapeBoarding(p);
  return boarded?'boarded' as const:undefined;
 }
 private cancelEscapeBoarding(p:Pedestrian){
  const task=p.escapeBoarding;if(!task)return;
  p.escapeBoarding=undefined;this.escapeDriverDoorUsers.delete(task.car);
  const {car}=task,door=DOOR.leftFront;
  if(!car.disposed&&!car.wrecked&&!car.doorMissing(door)&&!car.doors[door].closed)car.setDoorOpen(door);
  if(p.fleePlayer?.shooting?.entry===task.entry)p.fleePlayer.shooting.entry=undefined;
  if(p.stealBack?.entry===task.entry)p.stealBack=undefined;
 }
 private fallFromEscapeDoor(p:Pedestrian,task:EscapeBoarding){
  const point=this.fleeDriverDoor?.(task.car,p);
  if(point)this.placeOnGround(p,point.x,point.z,point.y);
  if(!task.car.doorMissing(DOOR.leftFront))task.car.setDoorOpen(DOOR.leftFront);
  this.cancelEscapeBoarding(p);
  this.scriptFall(p,'ko_spin_l',2000);
 }
 /** GunAimedAt's plain FleeEntity uses FleePoint hops, not the SmartFlee route. */
 private fleeQuietlyFromPlayerAim(p:Pedestrian){
  this.startDirectFlee(p,60,this.sim.player.position,()=>this.sim.player.position);
  if(!p.look)this.startTrackedLook(p,3000,()=>{
   const q=this.sim.player.position;
   return this.playerView()?.headPosition()??{...q,y:q.y+PED_ORIGIN_HEIGHT};
  });
 }
 private startDirectFlee(p:Pedestrian,safe:number,at:NativeV3,position:FleeSourcePosition){
  const origin={...at},target=this.directFleeTarget(p.actor.player.position,origin);
  p.flee=1000;p.retaliate=0;p.fleeFrom={x:origin.x,z:origin.z};
  p.fleePlayer={safe,check:1,direct:{origin,target,position,phase:'hop',remaining:0}};
 }
 private directFleeTarget(p:NativeV3,origin:NativeV3):NativeV3{
  const x=p.x-origin.x,z=p.z-origin.z,length=Math.hypot(x,z);
  const angle=-.33+Math.random()*.66,spread=3+Math.floor(Math.random()*3);
  const a=(length?x/length:1)*Math.cos(angle),b=(length?-z/length:0)*Math.sin(angle);
  return {x:p.x+(a+b)*spread,y:p.y,z:p.z-(a-b)*spread};
 }
 private stepDirectFlee(p:Pedestrian,flee:NonNullable<Pedestrian['fleePlayer']>,direct:DirectFlee,dt:number,expired:boolean){
  if(direct.phase==='lookAround'||direct.phase==='tired'){
   direct.remaining-=dt;
   if(direct.remaining>0)return;
   if(direct.phase==='tired'){p.flee=0;return;}
   direct.phase='tired';direct.remaining=2;
   p.view.playReaction('idle_tired',2,false,0,true);
   return;
  }
  if(!p.look&&this.frameDue&&Math.floor(Math.random()*100)<=5){
   const origin=direct.origin;
   this.startTrackedLook(p,2000,()=>origin);
  }
  const q=p.actor.player.position,source=direct.position();
  flee.check-=dt;
  if(flee.check<=0){
   flee.check+=1;
   if(source&&Math.hypot(source.x-direct.origin.x,source.y-direct.origin.y,source.z-direct.origin.z)>=1){
    direct.origin={...source};p.fleeFrom={x:source.x,z:source.z};
    direct.target=this.directFleeTarget(q,direct.origin);direct.phase='hop';p.flee=1000;
    this.pendingPanic.add(p);
    return;
   }
  }
  const reached=Math.hypot(q.x-direct.target.x,q.z-direct.target.z)<=.5;
  if(!source||expired||(reached&&direct.phase==='finalHop')){
   p.look=undefined;p.trackedLook=undefined;
   direct.phase='lookAround';direct.remaining=p.view.reactionDuration('flee_lkaround_01')??0;
   p.view.playReaction('flee_lkaround_01');p.flee=Infinity;
  }else if(reached){
   direct.target=this.directFleeTarget(q,direct.origin);
   // The reversed sphere check is against the newly sampled target, not the threat.
   if(Math.hypot(q.x-direct.target.x,q.z-direct.target.z)>flee.safe)direct.phase='finalHop';
  }
 }
 /** CEventHandler::ComputeShotFiredResponse (0x4BC710) for a ped hearing `shooter` (the player when undefined). Returns
  * false when the decision files are missing. */
 private shotFiredResponse(p:Pedestrian,shooter?:Pedestrian){
  const relationship=this.relationshipTo(p,shooter);
  if(this.informPartyEvent(p,EVENT.shotFired,relationship,shooter,true))return true;
  const task=this.decide(p,EVENT.shotFired,relationship);if(task===undefined)return false;
  switch(task){
   case TASK.killPedOnFoot:
    if(shooter&&pedTypeName(shooter)===pedTypeName(p))break;
    p.event={type:EVENT.shotFired,source:shooter};
    if(isKillTaskAppropriate({createdByMission:!!p.mission,holdsGun:this.holdsGun(p),attackerHoldsGun:true}))this.killPedOnFoot(p,shooter,EVENT.shotFired);else this.fleeFromAttacker(p,shooter,false);break;
   // ComputeShotFiredResponse (0x4BCB16): the stealth kill goes for whoever fired, a street ped too.
   case TASK.killPedOnFootStealth:p.event={type:EVENT.shotFired,source:shooter};this.killPedOnFoot(p,shooter,EVENT.shotFired);break;
   // 0x4BCA16: a criminal of another ped type who fired is hunted, or fled when the kill is not appropriate; the
   // player is left alone.
   case TASK.killCriminal:
    if(!shooter||pedTypeName(shooter)===pedTypeName(p))break;
    if(p.officer){this.respondToCopCriminalTask(p,shooter,EVENT.shotFired);break;}
    p.event={type:EVENT.shotFired,source:shooter};
    if(isKillTaskAppropriate({createdByMission:!!p.mission,holdsGun:this.holdsGun(p),attackerHoldsGun:true}))this.killPedOnFoot(p,shooter,EVENT.shotFired);else this.fleeFromAttacker(p,shooter,false);break;
   case TASK.smartFleeEntity:p.event={type:EVENT.shotFired,source:shooter};this.fleeFromAttacker(p,shooter,true);break;
   case TASK.carDriveMissionFleeScene:{
    const car=p.lastVehicle;
    if(!car||car.disposed)break;
    // On foot the selected driving task instead flees the listener's referenced vehicle.
    p.event={type:EVENT.shotFired,source:shooter};p.retaliate=0;
    this.startTrackedVehicleFlee(p,car,60);
    break;
   }
   case TASK.duckForever:
    p.event={type:EVENT.shotFired,source:shooter};this.startStandaloneDuck(p,0x967f/1000);break;
   case TASK.duck:
    // GetTaskDuck(true) checks the secondary duck slot, not a standalone event or scripted crouch.
    // The browser does not model that slot for NPCs, so this choice cannot start a crouch.
    break;
   case TASK.turnToFaceEntity:
    p.flee=0;p.fleePlayer=undefined;
    p.event={type:EVENT.shotFired,source:shooter};p.turnToFace={source:shooter};
    break;
  }
  return true;
 }
 private respondToCopCriminalTask(cop:Pedestrian,source:Pedestrian,type:number,weapon?:number){
  if(source.health<=0||this.ambientCrimeEnabled?.()===false)return;
  const current=cop.criminalTarget;
  if(current&&current.health>0){
   if(current===source)return;
   const slot=this.addCopCriminal(cop,source);
   // The unpatched PC task queues slot zero but skips the immediate damage retarget for it.
   const a=cop.actor.player.position,b=current.actor.player.position;
   if(type===EVENT.damage&&slot>0&&(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2<=25**2){
    cop.criminalTarget=source;cop.seekRoute=undefined;cop.gunFight=undefined;
   }
   return;
  }
  const attackerHoldsGun=this.hasActiveNonMeleeWeapon(source);
  if(!isKillTaskAppropriate({createdByMission:!!cop.mission,holdsGun:cop.copWeapon==='pistol',attackerHoldsGun})){
   if(cop.criminalTarget)return;
   this.clearCopSeek(cop);
   if(cop.crossing)this.cancelCrossing(cop);
   cop.event={type,source,weapon};
   this.fleeFromAttacker(cop,source,false);
   return;
  }
  if(source.mission||source.officer)return;
  // CTaskComplexKillCriminal's constructor checks the native type, not the model or crew assignment.
  switch(pedTypeName(source)?.toUpperCase()){
   case 'COP':case 'MEDIC':case 'FIREMAN':case 'MISSION1':return;
  }
  cop.flee=0;cop.fleePlayer=undefined;
  cop.criminalTarget=source;cop.copWeapon='pistol';cop.event={type,source,weapon};
 }
 private addCopCriminal(cop:Pedestrian,source:Pedestrian){
  const type=pedTypeName(source)?.toUpperCase();
  if(source.mission||source.officer||/^(COP|MEDIC|FIREMAN|MISSION[1-8])$/.test(type??''))return -1;
  const list=cop.criminalsToKill??=Array<Pedestrian|undefined>(5).fill(undefined);
  for(const [i,ped] of list.entries())if(ped&&ped.health<=0)list[i]=undefined;
  const existing=list.indexOf(source);
  if(existing>=0)return existing;
  const slot=list.indexOf(undefined);
  if(slot<0)return -1;
  list[slot]=source;
  source.wantedByPolice=true;
  source.cullExtraFarAway=true;source.removalDistanceMultiplier=.3;source.neededUntil=this.clock+300;
  return slot;
 }
 private nextCopCriminal(cop:Pedestrian,current:Pedestrian){
  const a=cop.actor.player.position;
  let best:Pedestrian|undefined,distance=Infinity;
  for(const candidate of cop.criminalsToKill??[]){
   if(!candidate||candidate===current||candidate.health<=0||!this.people.includes(candidate))continue;
   const b=candidate.actor.player.position,d=(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;
   if(d<distance){best=candidate;distance=d;}
  }
  return best;
 }
 private stepCopCriminalTask(cop:Pedestrian){
  const current=cop.criminalTarget;
  if(!current)return;
  // A mission can suspend a running task. Use the ordinary task teardown
  // before considering another queued NPC, even if the target is still alive.
  if(this.ambientCrimeEnabled?.()===false||cop.goTo||(this.law!.level>0&&this.activePursuitArrest(cop)))cop.criminalTarget=undefined;
  else if(current.health<=0||!this.people.includes(current))cop.criminalTarget=this.nextCopCriminal(cop,current);
  else return;
  cop.seekRoute=undefined;cop.gunFight=undefined;
  if(cop.criminalTarget)return;
  // CTaskComplexKillCriminal's destructor resets the officer's retention, not the suspect's queue flags.
  cop.neededUntil=this.clock;cop.cullExtraFarAway=false;cop.removalDistanceMultiplier=undefined;
 }
 /** CTaskSimpleStealthKill victim: KILL_Knife_Ped_Damage, then KILL_Knife_Ped_Die with death. */
 stealthKill(id:number,attacker:{x:number;z:number}){
  const p=this.people.find(p=>p.id===id);if(!p||p.health<=0||p.down>0||p.stealth)return false;
  const q=p.actor.player.position;p.actor.player.heading=Math.atan2(q.x-attacker.x,q.z-attacker.z);p.flee=0;p.impulse={x:0,z:0};p.actor.player.speed=0;
  p.stealth={phase:'wound',remaining:p.view.reactionDuration('kill_knife_ped_damage')??2.23};
  p.view.playReaction('kill_knife_ped_damage');
  return ()=>this.bodyHandles.has(p.body.handle)?p.actor.player.position:undefined;
 }
 private stepStealthVictim(p:Pedestrian,dt:number){
  const task=p.stealth;if(!task)return false;
  if(p.health<=0){p.stealth=undefined;return false;}
  task.remaining-=dt;
  if(task.remaining>0){
   p.view.step(dt,{x:0,y:0,cameraYaw:p.actor.player.heading,walk:true,sprint:false,jump:false},p.actor);
   return true;
  }
  if(task.phase==='finish'){p.stealth=undefined;return false;}
  // ManageAnim requests the terminal clip even when CEventDamage::AffectsPed refuses the knife damage.
  if(pedProofedAgainst(p,'melee')){
   p.stealth={phase:'finish',remaining:p.view.reactionDuration('kill_knife_ped_die')??0};
   p.view.playReaction('kill_knife_ped_die');
   return true;
  }
  const recruit=playerGroupMember(this,p);
  p.stealth=undefined;p.lastDamagedBy={player:true};p.lastWeaponDamage=WEAPON.knife;p.health=0;p.down=Infinity;
  setFallenCollider(p);p.view.playReaction('kill_knife_ped_die',Infinity);
  this.deadPedEvent(p);this.onKill?.({id:p.id,...pedTypeInfo(p),recruit,byPlayer:true},p);
  return false;
 }
 /** Development: stand a living civilian still at a renderer-frame point. Returns its id. */
 debugPlace(point:{x:number;y:number;z:number},heading=0,except:readonly number[]=[]){
  // A ped already fading out would vanish under the test; one still solid is preferred and the fade is cleared. The
  // peds in `except` (placed before) are left where they are.
  const free=(p:Pedestrian)=>!p.officer&&p.health>0&&p.down===0&&!except.includes(p.id);
  const p=this.people.find(p=>free(p)&&!p.fadeOut)??this.people.find(free);if(!p)return undefined;
  p.fadeOut=false;p.actor.player.position={...point};p.actor.player.heading=heading;p.actor.player.speed=0;p.impulse={x:0,z:0};p.flee=0;p.loiter=true;
  p.body.setTranslation({x:point.x,y:point.y+.9,z:point.z},true);p.collider.setTranslation({x:point.x,y:point.y+.9,z:point.z});
  return p.id;
 }
 /** Every pedestrian's position, living or dead, in browser space. */
 positions(){return this.people.map(p=>({...p.actor.player.position}));}
 /** CPedType::PoliceDontCareAboutCrimesAgainstPedType for a `ped:<id>` victim: gangs 1–10, criminals and dealers. */
 /** CGangWars::GangWarFightingGoingOn, which hurries dead bodies away. */
 gangWarFighting?:()=>boolean;
 /** CWeapon::TakePhotograph: every ped whose head the photo catches is marked photographed. */
 markPhotographed(caught:(head:Vector3)=>boolean){for(const p of this.people){const head=p.view.headPosition();if(head&&caught(head))p.photographed=true;}}
 /** CPed::bBeingChasedByPolice: a beat cop is chasing this ped as a criminal; `alive` is !IsStateDying. */
 chasedByPolice(victim:string|undefined){
  const id=victim?.startsWith('ped:')?Number(victim.slice(4)):NaN,ped=this.people.find(p=>p.id===id);
  if(!ped||!this.people.some(p=>p.officer&&p.chase?.target===ped))return undefined;
  return {alive:ped.health>0};
 }
 policeDontCare(victim:string|undefined){
  const id=victim?.startsWith('ped:')?Number(victim.slice(4)):NaN,ped=this.people.find(p=>p.id===id);
  return policeDontCareAboutPedType(ped&&pedTypeName(ped));
 }
 snapshot(){return {ready:!!this.catalog,pending:this.busy,error:this.error??null,hits:this.hits,roster:this.roster?.loaded??[],targets:this.pedTargets?.()??null,zone:this.pedZone?.()??null,gangs:this.gangRoster?Array.from({length:10},(_,g)=>this.gangRoster!.resident(g)):[],playerLook:+(this.playerLook?.blend??0).toFixed(2),attractors:[...this.attractorQueues.values()].reduce((n,q)=>n+q.peds.length,0),queues:[...this.attractorQueues.entries()].map(([key,q])=>({key,peds:[...q.peds]})),attractorTry:this.attractorDebug,people:this.people.map(p=>({id:p.id,model:p.modelRef,attract:p.attract?{key:p.attract.key,type:p.attract.type,phase:p.attract.phase,slot:p.attract.slot}:null,look:p.look?+p.look.blend.toFixed(2):null,drowning:!!p.drowning,drowned:!!p.drowned,chase:p.chase?p.chase.target.id:null,attackWave:!!p.attackWave,rage:p.rage?.phase??null,investigate:p.investigate?.phase??null,hangout:p.hangout?.phase??null,party:p.party?p.party.leader.id:null,stealBack:p.stealBack?.phase??null,air:p.air?{vz:+p.air.vz.toFixed(2),clip:p.air.clip??null}:null,landing:p.landing!==undefined,alpha:Math.round(p.alpha),fadeOut:p.fadeOut,officer:p.officer,copWeapon:p.officer?p.copWeapon:undefined,fight:p.fight?.stage??null,gunReact:p.gunReact?.phase??null,evade:p.evade?`${p.evade.kind}:${p.evade.phase}`:null,carReact:p.carReact?.clip??(p.carReact?'face':null),decisionMaker:p.decisionMaker,handle:p.collider.handle,stare:p.stare?`${p.stare.phase}:${p.stare.remaining.toFixed(1)}`:null,reaction:p.view.reactionName??null,downSeconds:Number.isFinite(p.down)?+p.down.toFixed(2):null,stuckUnderCar:!!p.stuckUnderCar,loiter:p.loiter,crossing:p.crossing?p.crossing.phase:null,blocked:+p.blocked.toFixed(2),stuck:+(p.stuck?.seconds??0).toFixed(2),gait:+p.gait.toFixed(2),scratch:+p.scratch.toFixed(2),stagger:+p.stagger.toFixed(2),retaliate:+p.retaliate.toFixed(2),flee:+p.flee.toFixed(2),target:p.target?.position.map(value=>+value.toFixed(1))??null,gang:p.gang,follow:p.follow,down:p.down,weapon:p.weapon?.info.type,gun:p.gunState&&{...p.gunState},position:{...p.actor.player.position},heading:p.actor.player.heading,health:p.health,state:p.stealth!==undefined&&p.health>0?'stealth':p.health<=0?'dead':p.down>0?'down':p.gunState?.reload?'reload':p.gunState?.active?'shoot':p.flee>0?'flee':'walk',visible:p.view.root.visible}))};}
   /** CWeapon::DoBulletImpact's skill test for a ped, before the damage lands: alive and not in the player's group. */
   trainsSkill(handle:number){const p=this.people.find(p=>p.collider.handle===handle);return !!p&&p.health>0&&!playerGroupMember(this,p);}
   /** Player damage to a pedestrian; the weapon system reports the native crime for the returned victim. */
   damageCollider(handle:number,damage:number,direction:{x:number;z:number},kind:DamageKind='bullet',hit?:{weapon?:number;point?:{x:number;y:number;z:number};piece?:number;fight?:MeleeFight;pistolWhip?:boolean;push?:{x:number;z:number};noSource?:boolean;byPlayer?:boolean},ignoreProofs=false){
    const p=this.people.find(p=>p.collider.handle===handle);if(!p)return false;
    if(p.health<=0){
     // CWeapon::GenerateDamageEvent: a bullet or blow on a body done dying (TASK_SIMPLE_DEAD) blends FLOOR_HIT, or
     // FLOOR_HIT_F on its front, held at its end, and counts as a hit with no damage event.
     if((kind!=='bullet'&&kind!=='melee')||hit?.noSource)return false;
     const dying=p.view.reactionName;
     // Treatment refreshes m_nDeathTimeMS for corpse removal; it does not restart CTaskSimpleDie.
     // Completion follows the animation clock (including script speed/time edits), then remains latched while
     // FLOOR_HIT itself restarts. A fatal FLOOR_HIT must finish like any other death animation first.
     if(!p.corpseHitReady&&!p.view.reactionPlayedOut)return false;
     p.corpseHitReady=true;
     const clip=isFrontClip(dying)?'floor_hit_f':'floor_hit';
     if(p.view.hasReaction(clip))p.view.playReaction(clip,Infinity);
     return true;
    }
    p.corpseHitReady=false;
    // CTaskSimpleStealthKill::MakeAbortable refuses ordinary (URGENT) damage on the victim: only the knife's own hit,
    // once KILL_KNIFE_PED_DIE plays, gets through, and that is the kill timer's.
    if(p.stealth!==undefined)return false;
    // CPhysical::CanPhysicalBeDamaged: drowning always gets through, a fall only past collision proofing.
    const proofed=hit?.weapon===WEAPON.drowning?false:hit?.weapon===WEAPON.fall?!!p.proofs?.collision:pedProofedAgainst(p,kind);
    if(!ignoreProofs&&proofed)return false;
    const piece=hit?.piece??this.hitPiece(p,hit?.point);
    if(kind==='bullet'&&hit?.byPlayer===false&&!npcDamageReaches(p,{},hit.weapon??WEAPON.pistol,true,piece))return false;
    if(kind==='bullet'&&bulletProofVestStops(p,hit?.weapon,piece))return false;
    this.noteEvent(p,EVENT.damage);
    // CPed::m_pLastEntityDamage: the player, unless nobody did it (`noSource`: drowning or a fall)
    // or someone else did (`byPlayer` false: a blast or a fire he did not start).
    const byPlayer=!hit?.noSource&&hit?.byPlayer!==false;
    if(p.networkControlled&&!this.networkHost&&byPlayer&&kind==='bullet'&&!this.applyingNetworkDamage){
     this.onNetworkDamage?.({id:p.networkId??p.id,damage,weapon:hit?.weapon??WEAPON.pistol,direction:{x:direction.x,z:direction.z},piece});
     return {id:p.id,...pedTypeInfo(p)};
    }
    if(byPlayer)p.lastDamagedBy={player:true};
    if(kind==='fire')return this.burn(p,damage,byPlayer);
    const wasRecruit=playerGroupMember(this,p);
    // FightHitPed reads the attacker's move damage even when the victim's pose is low (iOS 0x1003ab434).
    // CPedDamageResponseCalculator::ComputeWillKillPed: the mega punch cheat makes fists, knuckles and the parachute
    // deal the victim's whole health.
    const megaPunch=kind==='melee'&&megaPunchBlow(hit?.weapon??WEAPON.unarmed);
    // CPedDamageResponseCalculator::ComputeWillForceDeath (0x4AD610, not reversed): an instant-hit bullet in the head
    // kills outright, unless the ped is spared critical hits (bNoCriticalHits, SET_CHAR_SUFFERS_CRITICAL_HITS off).
    const headshot=kind==='bullet'&&(hit?.piece!==undefined||!!hit?.point)&&!p.noCriticalHits&&isInstantHitGun(hit?.weapon)&&piece===PED_PIECE.head;
    // iOS CPedDamageResponseCalculator::AccountForPedDamageStats (0x10028a070): any weapon's damage times the victim's
    // pedstats defend weakness (a player melee blow first reads his native attack strength); then the player's own blow on a member of his
    // group, short of a flamethrower or a blast, is cut to a tenth and to 12.5 at most.
    const nativeFields=kind==='bullet'||kind==='melee';
    let applied=nativeFields?pedDamageFactor(kind==='melee'?pedDamageFactor(damage,PLAYER_ATTACK_MULT):damage,p.defendMult):damage*p.defendMult;
    const weaponType=hit?.weapon??(kind==='explosion'?WEAPON.explosion:undefined);
    if(byPlayer&&wasRecruit&&weaponType!==WEAPON.flamethrower&&weaponType!==WEAPON.explosion)applied=Math.min(nativeFields?pedDamageFactor(applied,FRIENDLY_DAMAGE_FACTOR):applied*FRIENDLY_DAMAGE_FACTOR,FRIENDLY_DAMAGE_CAP);
    const response=(nativeFields?spendPedArmourFloat32:spendPedArmour)(applied,p.armour,weaponType),beforeHealth=nativeFields?Math.fround(p.health):p.health;
    p.armour=response.armour;
    p.health=megaPunch||headshot?0:(nativeFields?healthAfterFloat32:healthAfter)(p.health,response.damageHealth);
    // ComputeWillKillPed reports the remaining factor on survival, and pre-hit HP on death, rather than quantized field loss.
    applied=nativeFields?(p.health===0?beforeHealth:response.damageHealth):beforeHealth-p.health;
    const q=p.actor.player.position;
    // FightHitPed passes the attacker's position to the victim's GetLocalDirection (iOS 0x1003ab4cc–0x1003ab50c).
    const from=kind==='melee'&&byPlayer?this.sim.player.position:{x:q.x-direction.x,z:q.z-direction.z};
    const weapon=hit?.weapon??(kind==='melee'?WEAPON.unarmed:kind==='explosion'?WEAPON.explosion:kind==='spray'?WEAPON.spraycan:WEAPON.pistol);
    if(applied+response.damageArmour>0)p.lastWeaponDamage=weapon;
    if(this.keepCPRAfterDamage(p))return {id:p.id,...pedTypeInfo(p)};
    // Retain the existing immediate follow-field response; SCM owns actual script membership.
    // Kill accounting uses the membership captured before the wound, independently of this behavior flag.
    if(byPlayer&&p.follow){p.follow=false;p.holdPosition=undefined;p.foe=undefined;}
    // Every hit and death takes CEventDamage::ComputeAnim, melee with the attacker's fight move. Surviving blast
    // victims fall with the knockout clip for the hit direction at the push CWorld::TriggerExplosionSectorList
    // computed (explosionOnPed in the weapon system).
    const fight=kind==='melee'?hit?.fight:undefined;
    const reaction=this.damageReaction(p,weapon,applied,from,hit?.point,byPlayer,fight,hit?.pistolWhip,hit?.piece,response.damageArmour);
    if(p.health>0&&kind==='explosion'){
     const knockout=computeDeathAnim({weapon:WEAPON.explosion,pedPiece:PED_PIECE.torso,direction:browserLocalDirection(p.actor.player.heading,q.x-from.x,q.z-from.z),health:0,damageArmour:0,damageHealth:applied,victim:{player:false,inVehicle:false,moveState:PEDMOVE.still},source:{ped:true,player:true}});
     // An explosion's ApplyMoveForce sets the push; other blows keep the authored strength.
     this.hit(p,direction.x,direction.z,hit?.push?Math.hypot(hit.push.x,hit.push.z):Math.min(7,damage*.1),knockout.clip);
    }else if(p.health>0&&CHOKING_WEAPONS.has(weapon)&&!hit?.pistolWhip&&p.view.hasReaction('gas_cwr')){
     // CEventHandler::ComputeDamageResponse: a spray can, extinguisher or teargas hit gives CTaskSimpleChoking instead of
     // the hit clip (UpdateChoke: GAS_CWR, 1-2 s to go). ProcessPed is not reversed; the ped holds still for that
     // time, and the personality response below follows as DoComputeDamageAndResponseForPersonality does.
     if(!p.view.reactionName||p.view.reactionName!=='gas_cwr')p.view.playReaction('gas_cwr');
     p.stagger=Math.max(p.stagger,1+Math.random());
     if(byPlayer&&!this.damageResponse(p,weapon))this.fleeFromPlayer(p,60);
    }else{
     const floored=this.applyReaction(p,reaction,from);
     // ComputeDamageResponse: a victim of a weapon (not a blast) answers from its decision maker, standing or floored.
     // Without the decision files the victim flees its attacker to 60 and peds within 12 flee him to 45 (authored).
     if(byPlayer&&p.health>0&&!this.damageResponse(p,weapon)&&!floored){
      this.fleeFromPlayer(p,60);
      for(const o of this.people)if(o!==p&&!o.officer&&o.health>0&&!o.fleePlayer&&Math.hypot(o.actor.player.position.x-q.x,o.actor.player.position.z-q.z)<12)this.fleeFromPlayer(o,45);
     }
     if(p.health>0&&!floored)this.onPain?.(p,{...q});
    }
    const type=pedTypeInfo(p);
    if(p.health===0)this.onKill?.({id:p.id,...type,recruit:wasRecruit,byPlayer},p);
    return {id:p.id,officer:type.officer,pedType:type.pedType};
   }
 /** CTaskSimpleGiveCPR::MakeAbortable checks current HP and cumulative loss, after armour. */
 private keepCPRAfterDamage(p:Pedestrian){
  const order=p.order;
  if(order?.kind!=='playAnim'||order.cprInitialHealth===undefined)return false;
  if(p.health>10&&Math.fround(order.cprInitialHealth-p.health)<40)return true;
  this.abortCPR(p);
  return false;
 }
 private abortCPR(p:Pedestrian){
  const order=p.order;
  if(order?.kind!=='playAnim'||order.cprInitialHealth===undefined)return;
  if(p.view.reactionName===order.clip)p.view.clearReaction();
  this.startNextOrder(p);
 }
 /** Fallback pieces for melee and legacy damage adapters that supply no native bullet-collision piece. */
 private hitPiece(p:Pedestrian,point?:{x:number;y:number;z:number}){return pedPieceAt(p.actor.player.position,p.actor.player.heading,point);}
 private moveState(p:Pedestrian){
  const speed=p.actor.player.speed;
  return speed<.1?PEDMOVE.still:speed<(p.walkSpeed+p.runSpeed)/2?PEDMOVE.walk:speed<(p.runSpeed+p.sprintSpeed)/2?PEDMOVE.run:PEDMOVE.sprint;
 }
 /** CEventDamage::ComputeAnim for a pedestrian struck from `from`. */
 private damageReaction(p:Pedestrian,weapon:number,damage:number,from:{x:number;z:number},point:{x:number;y:number;z:number}|undefined,attackerIsPlayer:boolean,fight?:MeleeFight,pistolWhip=false,piece?:number,damageArmour=0){
  const q=p.actor.player.position;
  const direction=weapon===WEAPON.explosion
   ?browserLocalDirection(p.actor.player.heading,q.x-from.x,q.z-from.z)
   :browserLocalDirection(p.actor.player.heading,from.x-q.x,from.z-q.z);
  const sourceFight=damageSourceFight(fight);
  const result=computeDamageEventAnim({weapon,pedPiece:piece??(point?this.hitPiece(p,point):fight?PED_PIECE.torso:this.hitPiece(p,point)),direction,
   health:p.health,damageArmour,damageHealth:damage,
   victim:{player:false,inVehicle:false,taskRefusesAbort:this.fallRefusesDamage(p),moveState:this.moveState(p),upperBodyOnly:!!p.flags?.upperBodyDamageAnimsOnly,fallingOrGettingUp:p.down>0,headBelowRoot:this.headBelowRoot(p),lyingOnFront:isFrontClip(p.fallClip)},
   source:{ped:true,player:attackerIsPlayer,adrenaline:attackerIsPlayer&&this.sim.player.adrenaline>0,fight:sourceFight,pistolWhip:pistolWhip?{group:'melee_1',clip:'hita_2'}:undefined},megaPunch:megaPunchBlow(weapon),previousAnimId:p.damageAnimId,nextRandom:()=>this.damageRandom.next()});
  const hitClip=fight?.hits?.[fight.move];
  if(hitClip&&result.clip===hitClip.name.toLowerCase()&&!p.view.hasReaction(result.clip))p.view.installReactions({[result.clip]:hitClip});
  p.damageAnimId=result.id;return {...result,direction};
 }
 /** CEventHandler::IsKillTaskAppropriate's `!GetActiveWeapon().IsTypeMelee()`: a knife or a bat is no gun. */
 private holdsGun(p:Pedestrian){return !!p.weapon&&p.weapon.info.fire!=='melee'&&p.weapon.info.type>WEAPON_LAST_MELEE;}
 /** IsKillTaskAppropriate checks the active weapon's fire mode, not the damage event's weapon. */
 private hasActiveNonMeleeWeapon(p:Pedestrian){return p.officer?p.copWeapon==='pistol':!!p.weapon&&p.weapon.info.fire!=='melee';}
 /** CTaskSimpleFall::MakeAbortable(ABORT_PRIORITY_URGENT): through the fall and the time lying down, damage that
  * leaves the ped alive does not abort the fall (only CTaskSimpleGetUp gives way). The hit lands but plays nothing,
  * and he gets up on his first timer. Health is already reduced by the hit here, as ComputeDamageResponse has run. */
 private fallRefusesDamage(p:Pedestrian){
  if(!(p.health>=1)||!(p.down>0)||!Number.isFinite(p.down)||p.landing!==undefined||p.air)return false;
  return p.down>(p.view.reactionDuration(getUpClip(p.fallClip??'ko_skid_front'))??1.37);
 }
 /** The ped's root is over its head bone: down and not yet half way through its get-up clip (CTaskSimpleGetUp's
  * time progress under 0.5, past which EventHandler gives a normal death clip). */
 private headBelowRoot(p:Pedestrian){
  if(!(p.down>0))return false;if(!Number.isFinite(p.down))return true;
  const getUp=p.view.reactionDuration(getUpClip(p.fallClip??'ko_skid_front'))??1.37;
  return p.down>getUp*.5;
 }
 /** CPhysical::ApplyMoveForce divides by the ped's 70 mass into move speed per 1/50 s frame. */
 private static nativeImpulse(force:number){return force*50/70;}
 /** Plays a native reaction. Deaths hold their clip; floored victims are
  * pushed away from the source; everyone else staggers. Returns whether the
  * victim was floored. The native vertical force of 5 is not applied: NPC
  * bodies are kinematic here. */
 private applyReaction(p:Pedestrian,result:DamageAnimResult&{direction:number},from:{x:number;z:number},attacker?:Pedestrian){
  const q=p.actor.player.position,away={x:q.x-from.x,z:q.z-from.z};
  if(p.health<=0){
   clearScriptArrest(p);
   this.hit(p,away.x,away.z,WorldPedestrians.nativeImpulse(result.force),result.clip??'ko_shot_front');
   p.down=Infinity;p.view.playReaction(result.clip??'ko_shot_front',Infinity);return true;
  }
  // The fall refused the hit (fallRefusesDamage): EventHandler drops the response, so nothing plays.
  if(result.id===ANIM_ID.doorLHingeO)return false;
  // Once he is getting up, a new CTaskComplexFallAndGetUp replaces the one he is in: the KO_SKID clip plays and his
  // time down starts again. A landing's own fall damage leaves the landing's knockdown alone.
  if(result.fallDown){if(p.down>0&&Number.isFinite(p.down)&&p.landing===undefined&&!p.air)p.down=0;this.hit(p,away.x,away.z,WorldPedestrians.nativeImpulse(result.force),result.clip??'ko_skid_front');return true;}
  this.hits++;
  if(result.clip&&!isPartialShotHit(result.id))p.view.playHitReaction(result.clip,result.direction===0?attacker?.collider.handle:undefined);
  else if(p.view.gettingHit)return false;
  else if(result.clip)p.view.playReaction(result.clip);
  // CTaskSimpleBeHit holds the victim until its hit clip ends.
  p.stagger=result.clip?p.view.reactionDuration(result.clip)??.5:.5;return false;
 }
 /** CWanted::WorkOutPolicePresence: living officers within `radius` of a point. */
 policePresence(point:{x:number;y:number;z:number},radius:number){return this.people.filter(p=>pedTypeInfo(p).officer&&p.health>0&&Math.hypot(p.actor.player.position.x-point.x,p.actor.player.position.y+1-point.y,p.actor.player.position.z-point.z)<radius).length;}
 /** FindObjectsInRange with the 2D option includes corpses and checks origins, not collision bounds. */
 hasPedOriginNear2D(x:number,z:number,radius:number){return this.people.some(p=>(p.actor.player.position.x-x)**2+(p.actor.player.position.z-z)**2<=radius**2);}
  /** CEventGunShot's global range override, shared with the script and stable across population replacement. */
  gunshotSenseRangeForRiot2:()=>number=()=>-1;
  /** CEventGunShot::AffectsPed: street peds within 45 units of the shooter hear a shot, and a
   * silenced shot only reaches peds facing the muzzle with a clear line of sight. They answer from their decision
   * maker; without the decision files they flee as frighten() makes them. */
  gunShot(start:{x:number;y:number;z:number},silent:boolean,shooter?:number,end?:{x:number;y:number;z:number}){
   const source=shooter===undefined?undefined:this.people.find(o=>o.id===shooter);
   if(shooter!==undefined&&!source)return;
   if(end){
    const from={x:start.x,y:-start.z,z:start.y},to={x:end.x,y:-end.z,z:end.y};
    for(const p of this.people)if(p.health>0&&gunshotWhizzedBy(from,to,this.nativeOrigin(p)))this.noteEvent(p,EVENT.shotFiredWhizzedBy);
   }
   const origin=this.nativeOrigin(source??'player');
   const sourceBody=source?.body??this.sim.playerBody;
   this.onGunShot?.({muzzle:start,origin:{x:origin.x,y:origin.z,z:-origin.y},silent,byPlayer:shooter===undefined,sourcePedType:source&&pedTypeName(source),sourceBody});
   for(const p of this.people){
    // Not the shooter itself, nor anyone in its group (the player's recruits when the player fires).
    if(p.health<=0||p.id===shooter||shooter===undefined&&playerGroupMember(this,p))continue;
    // CEventGunShot::AffectsPed: officers pursuing CJ or eligible to join ignore NPC shots.
    if(p.officer&&source&&this.law?.level&&(this.activePursuitArrest(p)||this.canJoinPursuit(p)))continue;
    // CPedGroups::AreInSameGroup(ped, firedBy): a gang party's or the player's group's own shots go unheard by it.
    if(source&&(source.party&&p.party===source.party||playerGroupMember(this,source)&&playerGroupMember(this,p)||this.sameScriptGroup?.(source,p)))continue;
    const q=p.actor.player.position;
    const fov=p.ranges?.sense??(/^GANG(?:[1-9]|10)$/i.test(pedTypeName(p)??'')?40:15),range=gunshotSenseRange(!!p.mission,this.gunshotSenseRangeForRiot2(),fov);
    if(!gunshotWithinRange(origin,this.nativeOrigin(p),range))continue;
    if(silent&&!canSeeGunshot(this.sim.world,{x:q.x,y:q.y+PED_ORIGIN_HEIGHT,z:q.z},p.actor.player.heading,start,p.body,sourceBody))continue;
    this.glanceAtGunshot(p,source);
    // The glance is secondary; active fights and assigned police duties keep their primary task.
    if(p.retaliate>0||p.attackWave||p.warFoe||p.turfFoe||p.order?.kind==='killPed'||p.officer&&(p.goTo||p.arrest>0))continue;
    this.noteEvent(p,EVENT.shotFired);
    // Player gunfire can replace an NPC gunshot response, but not damage or an aimed gun.
    if(!this.takesPriority(p,EVENT.shotFired,source))continue;
    if(this.shotFiredResponse(p,source))continue;
    if(p.officer)continue;
    // CEventGunShot's flee answer is CTaskComplexSmartFleeEntity(firedBy, 60).
    if(!source){this.fleeFromAttacker(p,undefined,true);continue;}
    if(!p.fleePlayer){p.flee=Math.max(p.flee,8);p.fleeFrom={x:start.x,z:start.z};this.onFlee?.(p,{...q});}
   }
  }
 private glanceAtGunshot(p:Pedestrian,source?:Pedestrian){
   const dm=this.scriptDecisionMaker?.(p.decisionMaker)??this.catalog?.decisionMakers[p.decisionMaker];
   if(p.look||p.view?.inVehiclePose||!dm?.get(EVENT.shotFired)?.some(choice=>choice.task===TASK.lookAt))return;
   if(makeDecision(dm,EVENT.shotFired,this.relationshipTo(p,source),false,()=>this.damageRandom.next()/32768,[])!==TASK.lookAt)return;
   this.startTrackedLook(p,2000,()=>{
    if(source&&!this.people.includes(source))return undefined;
    const q=(source?.actor.player??this.sim.player).position;
    return (source?source.view:this.playerView())?.headPosition()??{...q,y:q.y+PED_ORIGIN_HEIGHT};
   });
 }
  /** CTaskComplexSmartFleeEntity on the player (safe distance 60 for damage, gunshots and aimed guns, 45 for a panicked
   * ped seen): sprint from where he stands, re-reading his position each second once he has moved a unit, until the
   * ped is `safe` from that point. CTaskComplexSmartFleePoint's route is a stub, so the ped runs straight away. */
  fleeFromPlayer(p:Pedestrian,safe:number,from?:Pedestrian,scream=true){
   const player=from?from.actor.player.position:this.sim.player.position,q=p.actor.player.position,target=p.target;
   // Join the path network when the ped has strayed from its route.
   if(!target||Math.hypot(target.position[0]-q.x,-target.position[1]-q.z)>20){const n=this.closestNode(q,20);if(n){p.target=n;p.previousNode=undefined;}}
   p.flee=Math.max(p.flee,SMART_FLEE_SECONDS);p.fleeFrom={x:player.x,z:player.z};p.fleePlayer={safe,check:SMART_FLEE_CHECK_SECONDS,from};p.retaliate=0;
   if(scream)this.onFlee?.(p,{...p.actor.player.position});
  }
  /** CTaskComplexWanderCop::LookForCarAlarms: the player's automobile with its alarm sounding within 20 units of a
   * wandering cop sets one star (SetWantedLevelNoDrop). */
  private lookForCarAlarms(p:Pedestrian){
   const v=this.playerVehicle?.();if(!v||!v.alarm||v.wrecked)return;
   const q=p.body.translation();
   if((q.x-v.position.x)**2+(q.y-v.position.y)**2+(q.z-v.position.z)**2<400)this.law?.setLevelNoDrop(1);
  }
  /** CTaskComplexWanderCop::LookForStolenCopCars: a clean player aboard a law enforcer earns one star. */
  private lookForStolenCopCars(){
   const v=this.playerVehicle?.();
   if(v&&v.law&&this.law&&!this.law.level)this.law.setLevelNoDrop(1);
  }
  /** CTaskComplexWanderCop::LookForCriminals: the first gangster or criminal wandering within 10 units ahead of the
   * cop in clear sight is chased (CEventPedToChase, a 30 s seek) and flees him for good (CEventPedToFlee's
   * CTaskComplexSmartFleeEntity, 100 units safe); the cop looks again 30 s later, skipping the last non-gang criminal. */
  private lookForCriminals(p:Pedestrian){
   const q=p.body.translation(),fx=Math.sin(p.actor.player.heading),fz=Math.cos(p.actor.player.heading);
   for(const o of p.pedScanner?.entities??[]){
    if(!o||o==='player'||o.health<=0)continue;
    const gangster=pedTypeInfo(o).gang!==undefined,criminal=/^CRIMINAL$/i.test(pedTypeName(o)??'');
    if(!gangster&&(!criminal||o===p.lastCriminal))continue;
    // The active task must be the wander: no flight, fight, reaction, attractor, errand or crew duty.
    if(o.down>0||this.answering(o)||o.stagger>0||o.attract||o.follow||o.crew||o.loiter||o.hangout
     ||o.order||o.sequence||o.goTo||o.fight||o.drowning||o.air||o.landing!==undefined)continue;
    const c=o.body.translation(),dx=c.x-q.x,dy=c.y-q.y,dz=c.z-q.z,d=Math.hypot(dx,dy,dz);
    if(d>=10||dx*fx+dz*fz<=0||d<1e-3)continue;
    if(!this.wanderSightClear(q,c,d))continue;
    this.noteEvent(p,EVENT.pedToChase);this.noteEvent(o,EVENT.pedToFlee);
    p.seekRoute=undefined;
    p.chase={target:o,seconds:30,point:{...o.actor.player.position},refresh:1};p.criminalsAt=this.clock+30;p.lastCriminal=o;
    this.startTrackedPedFlee(o,p,100,Infinity);
    o.retaliate=0;o.gunReact=undefined;
    this.onFlee?.(o,{...o.actor.player.position});
    return;
   }
  }
  private clearCopSeek(p:Pedestrian){
   if(p.chase?.finish==='tired'&&p.view.reactionName==='idle_tired')p.view.clearReaction();
   p.chase=undefined;p.seekRoute=undefined;
  }
  private stepCopSeek(p:Pedestrian,dt:number){
   const chase=p.chase!;
   return this.stepCopEntitySeek(p,dt,chase,chase.target.actor.player.position,1,()=>this.clearCopSeek(p));
  }
  private clearPursuitCarSeek(p:Pedestrian){
   if(p.pursuitCarSeek?.finish==='tired'&&p.view.reactionName==='idle_tired')p.view.clearReaction();
   p.pursuitCarSeek=undefined;p.seekRoute=undefined;p.pursuitRetry=this.clock+3;
  }
  private stepCopEntitySeek(p:Pedestrian,dt:number,chase:{point:NativeV3;seconds:number;refresh:number;finish?:'face'|'tired'},target:NativeV3,radius:number,finish:()=>void){
   const state=p.actor.player;
   const stop={dx:0,dz:0,speed:0};
   if(chase.finish==='tired'){
    chase.seconds-=dt;if(chase.seconds<=0)finish();
    return stop;
   }
   if(chase.finish==='face'){
    const x=target.x-state.position.x,z=target.z-state.position.z;
    if(x*x+z*z<1e-6){finish();return stop;}
    const turned=achieveHeadingStep(state.heading,Math.atan2(x,z),p.headingChange,dt);
    state.heading=turned.heading;
    if(turned.done)finish();
    return stop;
   }
   chase.seconds-=dt;
   if(chase.seconds<=0){
    chase.finish='tired';chase.seconds=1;
    if(p.view.hasReaction('idle_tired'))p.view.playReaction('idle_tired',1);
    return stop;
   }
   chase.refresh-=dt;
   const distance=(at:NativeV3)=>Math.hypot(at.x-state.position.x,at.z-state.position.z);
   if(chase.refresh<=0||distance(chase.point)<=radius){
    chase.refresh=1;chase.point={...target};
    if(distance(target)<=radius){chase.finish='face';return stop;}
   }
   return {...this.seekStep(p,chase.point,dt,{keepUnchangedRoute:true}),speed:distance(chase.point)>2?p.runSpeed:p.walkSpeed};
  }
  /** CEventDeadPed for a ped killed by stealth (CEventDeadPed::AffectsPed: only stealth kills, the living peds
   * within 8 units in 3D with the body ahead of them, never a body under water). Each answers by its decision
   * maker (event 11): investigate, flee, duck, or do nothing. The default Cop decision maker does nothing. */
  private deadPedEvent(dead:Pedestrian){
   const b=dead.actor.player.position;
   if(dead.drowning||dead.drowned||this.submerged(dead))return;
   this.lookAtDeadPedAsPlayer(dead);
   for(const o of this.people){
    // CEventDeadPed is priority 15: a ped answering a stronger event (a fight, a flee from a shot) ignores the body.
    if(o===dead||o.health<=0||o.down>0||o.investigate||o.follow||o.look&&o.lookTarget===dead||!this.takesPriority(o,EVENT.deadPed,dead))continue;
    const q=o.actor.player.position,dx=b.x-q.x,dy=b.y-q.y,dz=b.z-q.z;
    if(dx*dx+dy*dy+dz*dz>64||dx*Math.sin(o.actor.player.heading)+dz*Math.cos(o.actor.player.heading)<0)continue;
    const relationship=this.relationshipTo(o,dead);
    const task=this.decide(o,EVENT.deadPed,relationship,this.deadPedRandom)??deadPedDecisionTask(o.decisionMaker,relationship,this.deadPedRandom);
    if(task===TASK.investigateDeadPed){
     o.event={type:EVENT.deadPed,source:dead};
     o.investigate={phase:'stand',time:1,body:dead,start:{x:q.x,z:q.z},lookMs:5000+Math.floor(this.deadPedRandom()*2000)};o.loiter=false;
    }else if(task===TASK.smartFleeEntity){
     this.startTrackedPedFlee(o,dead,100000);o.retaliate=0;o.event={type:EVENT.deadPed,source:dead};
     this.onFlee?.(o,{...q});
    }else if(task===TASK.duckForever){o.duckTimer=DUCK_FOREVER_SECONDS;o.actor.player.crouched=true;o.event={type:EVENT.deadPed,source:dead};}
   }
  }
  /** CEventDanger (priority 20), which a low aircraft raises (CAutomobile::DoHeliDustEffect): AffectsPed reaches the living
   * peds within `radius` of it across the ground. The decision files answer it (event 75): street peds smart-flee the
   * aircraft with a safe distance of 100000 (ComputeDangerResponse), gang members inform their group (an avoided task,
   * so nothing) and cops have no answer. The source is the pilot: the player, a cop, or no one in an empty aircraft,
   * whose source type the unreversed ComputeEventSourceType leaves unknown (neutral here). The player's recruits answer
   * as a group, which is not modelled. */
  danger(at:FleeSourcePosition,radius:number,pilot:'player'|'cop'|undefined){
   const c=at();if(!c)return;
   for(const p of this.people){
    if(p.health<=0||p.follow)continue;
    const q=p.actor.player.position;if((q.x-c.x)**2+(q.z-c.z)**2>radius*radius)continue;
    if(!this.takesPriority(p,EVENT.danger))continue;
    const relationship=pilot==='player'?this.relationshipTo(p):pilot==='cop'?this.relationshipTo(p,{pedType:'COP'} as Pedestrian):RELATIONSHIP.neutral;
    const task=this.decide(p,EVENT.danger,relationship);
    // CAR_DRIVE_MISSION_FLEE_SCENE falls through to the smart flee for a ped on foot.
    if(task!==TASK.smartFleeEntity&&task!==TASK.carDriveMissionFleeScene)continue;
    // GetSourceEntity returns the driver when present, otherwise the aircraft itself.
    p.event={type:EVENT.danger,vehicleSource:at};this.startTrackedFlee(p,100000,c,at);
    p.retaliate=0;p.gunReact=undefined;p.investigate=undefined;
    this.onFlee?.(p,{...q});
   }
  }
  /** ComputeTargetPos approaches from the investigator's side, with one unit of retarget hysteresis. */
  private corpseApproach(position:NativeV3,body:NativeV3,previous:NativeV3|undefined):NativeV3{
   const x=position.x-body.x,y=position.y-body.y,z=position.z-body.z,length=Math.hypot(x,y,z);
   const scale=length>0?2/length:0,target={x:body.x+x*scale,y:body.y+y*scale,z:body.z+z*scale};
   return previous&&(target.x-previous.x)**2+(target.y-previous.y)**2+(target.z-previous.z)**2<=1?previous:target;
  }
  /** GangLeader::ShouldLoadGangAnims also gates SignalAtPed, using the player's full vehicle speed. */
  private gangAnimsAllowed(){return !this.populationStreamingBusy()&&(this.playerVehicleSpeed?.(true)??0)<=.2;}
  private canHandSignal(p:Pedestrian){return /^(GANG1|GANG2|GANG3|GANG5|GANG8)$/i.test(pedTypeName(p)??'');}
  private handSignalClip(p:Pedestrian,random:()=>number){return `gsign${1+Math.floor(random()*5)}${p.weapon?'lh':''}`;}
  // Not the player's recruits (they answer as his group) nor a mission ped carrying out a script task: neither drops
  // what it is doing for this authored fright (an explosion raises no event for bystanders in CExplosion).
  private canPanic(p:Pedestrian){
   return !p.officer&&!p.follow&&!(p.mission&&this.hasScriptTask(p))&&p.health>0&&!p.fleePlayer;
  }
  frighten(position:{x:number;z:number},radius:number,cause?:'explosion'|Pedestrian){
   for(const p of this.people){
    // A mission actor can be waiting for a sequence. A nearby impact must not
    // scatter those bystanders. The victim still reacts to the hit itself.
    if(cause!==undefined&&p.mission&&p!==cause)continue;
    if(!this.canPanic(p)||Math.hypot(p.actor.player.position.x-position.x,p.actor.player.position.z-position.z)>=radius)continue;
    p.flee=Math.max(p.flee,8);p.fleeFrom={...position};this.onFlee?.(p,{...p.actor.player.position});
   }
  }
  /** A ped by collider, living or dead, while it is in the world: where a fire on it burns (CFire::ProcessFire). */
  pedPosition(handle:number){const p=this.people.find(q=>q.collider.handle===handle);return p&&{position:{...p.body.translation()},dead:p.health<=0,submerged:this.submerged(p)};}
  /** DoBulletImpact samples the struck piece and the victim's health after GenerateDamageEvent for its blood FX. */
  bulletImpact(handle:number,point?:{x:number;y:number;z:number},piece?:number){const p=this.people.find(p=>p.collider.handle===handle);return p&&{head:(piece??this.hitPiece(p,point))===PED_PIECE.head,dead:p.health<=0,pedType:pedTypeName(p)};}
  /** Bullet-only native skinned collision. Movement and other physical queries retain their controller shapes. */
  bulletLine(from:{x:number;y:number;z:number},direction:{x:number;y:number;z:number},range:number,options:BulletLineOptions){
   const targets:SkinnedPedBulletTarget[]=this.people.filter(p=>p.body.isEnabled()&&p.collider.isEnabled()&&p.view.hasHitSpheres).map(p=>({body:p.body,collider:p.collider,bounds:()=>p.view.hitBounds(),hitSpheres:()=>p.view.hitSpheres()}));
   const player=this.playerView();
   if(this.sim.playerBody.isEnabled()&&this.sim.playerCollider.isEnabled()&&player?.hasHitSpheres)targets.push({body:this.sim.playerBody,collider:this.sim.playerCollider,bounds:()=>player.hitBounds(),hitSpheres:()=>player.hitSpheres()});
   return skinnedPedBulletLine(this.sim.world,from,direction,range,options,targets);
  }
 /** FightStrike checks nearby peds against a single move's contact spheres at the impact frame. */
 meleePedContacts(from:RAPIER.Vector,probes:readonly RAPIER.Vector[],radius:number,intended?:number){
  const hits:{handle:number;point:RAPIER.Vector}[]=[];
  for(const p of this.people){
   if(intended!==undefined&&p.collider.handle!==intended||!p.body.isEnabled()||!p.collider.isEnabled()||p.view.inVehiclePose)continue;
   const feet=p.actor.player.position;
   // A conservative cull before sampling the current skeletal collision pose.
   if(!probes.some(probe=>(feet.x-probe.x)**2+(feet.z-probe.z)**2<(2+radius)**2))continue;
   p.view.update(p.actor,1);
   const point=meleeSphereContact(probes,radius,p.view.hitSpheres());
   if(point&&meleePathClear(this.sim.world,from,point,this.sim.playerBody,p.body))hits.push({handle:p.collider.handle,point});
  }
  return hits;
 }
 /** RequirePistolWhip tests the locked ped or the current ped scanner against the head-height and facing limits. */
 canPistolWhip(feet:RAPIER.Vector,heading:number,locked?:number){
  const sin=Math.sin(heading),cos=Math.cos(heading),rootHeight=feet.y+PED_ORIGIN_HEIGHT;
  const valid=(ped:Pedestrian|'player'|undefined)=>{
   if(!ped||ped==='player'||ped.health<=0||ped.down>0||!ped.body.isEnabled()||!ped.collider.isEnabled()||ped.view.inVehiclePose)return false;
   const q=ped.actor.player.position,dx=q.x-feet.x,dz=q.z-feet.z;
   if(dx*dx+dz*dz>=1)return false;
   const forward=dx*sin+dz*cos;
   if(forward<=0||Math.abs(dx*cos-dz*sin)>=forward/Math.sqrt(3))return false;
   ped.view.update(ped.actor,1);
   const head=ped.view.headPosition();
   return !!head&&head.y>rootHeight&&head.y<rootHeight+1.5;
  };
  const target=locked===undefined?undefined:this.people.find(p=>p.collider.handle===locked);
  return target?valid(target):this.playerPedScanner.entities.some(valid);
 }
 /** ChooseAttackPlayer scans the nearby ped list for the smallest turn within two units (iOS 0x1003aa574). */
 standingMeleeHeading(feet:RAPIER.Vector,heading:number){
  let bestHeading:number|undefined,bestTurn=Infinity;
  for(const ped of this.playerPedScanner.entities){
   if(!ped||ped==='player'||ped.health<=0||!ped.body.isEnabled()||!ped.collider.isEnabled())continue;
   const q=ped.actor.player.position;
   if(pedScanDistanceSquared(feet,q)>=4)continue;
   const dx=q.x-feet.x,dz=q.z-feet.z;
   if(dx===0&&dz===0)continue;
   const towards=Math.atan2(dx,dz),delta=towards-heading;
   const turn=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)));
   if(turn<bestTurn){bestTurn=turn;bestHeading=towards;}
  }
  return bestHeading;
 }
 /** The player branch of FindTargetOnGround scans the frontal 60 degrees for a low head in reach. */
 groundMeleeTarget(feet:RAPIER.Vector,heading:number,radius:number){
  let best:{handle:number;position:RAPIER.Vector;angle:number;dead:boolean}|undefined;
  for(const p of this.people){
   if(!p.body.isEnabled()||!p.collider.isEnabled()||p.view.inVehiclePose)continue;
   const {position,heading:targetHeading}=p.actor.player,dx=position.x-feet.x,dz=position.z-feet.z;
   const delta=Math.atan2(dx,dz)-heading,angle=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta))),dead=p.health<=0;
   if(angle>=Math.PI/3||best&&angle>=best.angle&&(!best.dead||dead))continue;
   if(!groundMeleeTargetWithinReach(dx,dz,targetHeading,radius,true,false))continue;
   if(!dead){
    p.view.update(p.actor,1);
    const head=p.view.headPosition();
    if(!head||head.y>=feet.y+PED_ORIGIN_HEIGHT-.2)continue;
   }
   if(!meleePathClear(this.sim.world,{...feet,y:feet.y+.9},{...position,y:position.y+.25},this.sim.playerBody,p.body))continue;
   best={handle:p.collider.handle,position,angle,dead};
  }
  return best;
 }
  // bNeverEverTargetThisPed keeps a ped out of the lock-on the weapon system draws its targets from.
  /** Living peds for the weapons; `all` keeps those SET_CHAR_NEVER_TARGETTED hides from targeting. */
  targets(all=false,point:'body'|'torso'='body'){
   return this.people.filter(p=>p.health>0&&(all||!p.neverTargeted)).map(p=>{
    // BONE_SPINE1 is the centre of a torso sphere in AnimatePedColModelSkinned.
    const torso=point==='torso'&&p.view.hasHitSpheres?p.view.bonePosition(3):undefined;
    return {handle:p.collider.handle,id:p.id,fireProof:!!p.proofs?.fire,position:{...(torso??p.body.translation())},inAir:!!p.air||p.landing!==undefined,officer:pedTypeInfo(p).officer,armed:!!p.weapon,attacking:p.retaliate>0,down:p.down>0,noCriticalHits:!!p.noCriticalHits,crew:p.follow};
   });
  }
 /** Drive-by world-query candidates retain dead entries until the native aim stage filters them. */
 driveByAimCandidates(){return this.people.filter(p=>p.body.isEnabled()).map(p=>{const q=p.actor.player.position;return {position:{x:q.x,y:q.y+PED_ORIGIN_HEIGHT,z:q.z},state:p.health<=0?55:0};});}
 /** CPopulation::RemovePed by collider handle; false when the handle is not a ped. */
 removeCollider(handle:number){const p=this.people.find(p=>p.collider.handle===handle);if(!p)return false;this.remove(p);this.people.splice(this.people.indexOf(p),1);return true;}
 /** ClearSpaceForMissionEntity's removal: only a ped CPed::CanBeDeleted allows, which is neither one a mission made nor
  * a follower of the player's group. */
 isDeletableCollider(handle:number){
  const ped=this.people.find(p=>p.collider.handle===handle);
  return !!ped&&this.canDeleteWorldPed(ped);
 }
 *roadblockPedOrigins(){
  for(const p of this.people){
   if(!p.body.isEnabled()||!p.collider.isEnabled())continue;
   const q=p.actor.player.position;
   yield {handle:p.collider.handle,position:{x:q.x,y:q.y+PED_ORIGIN_HEIGHT,z:q.z}};
  }
 }
 removeDeletableCollider(handle:number){
  const index=this.people.findIndex(p=>p.collider.handle===handle),ped=this.people[index];
  if(!ped||!this.canDeleteWorldPed(ped))return false;
  this.remove(ped);this.people.splice(index,1);return true;
 }
 /** The peds' rigid body handles (the camera's cone cast never tests peds). */
 readonly bodyHandles=new Set<number>();
 /** CPopulation::RemovePed; CPedGroupMembership drops a deleted member, which breaks up a party left without its leader
  * or with one member. */
 private remove(p:Pedestrian){
  this.newStreetPeds.delete(p);
  this.cancelEscapeBoarding(p);
  clearScriptArrest(p);this.playerPedScanner.forget(p);
  for(const criminal of p.criminalsToKill??[])if(criminal){
   criminal.neededUntil=this.clock;criminal.cullExtraFarAway=false;criminal.removalDistanceMultiplier=undefined;
  }
  for(const other of this.people){
   other.pedScanner?.forget(p);
   const list=other.criminalsToKill,slot=list?.indexOf(p)??-1;
   if(list&&slot>=0)list[slot]=undefined;
  }
  this.leaveParty(p);this.bodyHandles.delete(p.body.handle);if(p.attract)this.departAttractor(p);p.gun?.dispose();p.stick?.dispose();p.view.dispose();this.sim.world.removeCharacterController(p.controller);this.sim.world.removeRigidBody(p.body);
 }
  update(now:number,gameFrames=1){
   if(this.disposed||!this.catalog)return;
   const player=this.populationCenter();
   let leader:NativeV3|undefined;
   // CPopulation::ManagePed: the hard range culls off-screen peds and fades visible ones.
   const pcdm=this.pcdm(),clock=now/1000;this.clock=Math.max(this.clock,clock);
   this.people=this.people.filter(p=>{const keep=(()=>{
    if(p.networkControlled)return true;
    // CPedGroupMembership::Process drops a dead member from the group at once (PedGroupMembership.cpp:126-136), and a
    // body is no police car's crew or attack wave: the dead fade like anyone else (8 s in a gang war, else 30 s).
    if(p.health<=0){p.follow=false;p.crew=undefined;p.attackWave=false;this.leaveParty(p);}
    // Membership is independent of the active task. Keep the iOS area exception for street recruits.
    if(p.follow&&!p.mission&&!p.flags?.neverLeavesGroup&&(p.areaCode??0)===(this.visibleArea?.()??0)){
     leader??=this.playerVehicle?.()?.position??this.sim.player.position;
     const a=p.actor.player.position;
     if((a.x-leader.x)**2+(a.y-leader.y)**2+(a.z-leader.z)**2>this.groupSeparationRange**2&&
        this.scriptGroupFollowers?.(p)===undefined)this.leaveGroup(p);
    }
    if(p.party&&p.party.leader!==p&&!p.flags?.neverLeavesGroup){
     const a=p.actor.player.position,b=p.party.leader.actor.player.position;
     if((a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2>60**2)this.leaveParty(p);
    }
    // CWorld::RemoveFallenPeds (World.cpp:1312): a ped through the map (MAP_Z_LOW_LIMIT) the script made is set two
    // units over the nearest pedestrian node with its speed gone, and one the game made is removed. Left to fall,
    // Sweet dropped through the ramp at Grove's west end in SWEET1B and fell for ever, and the mission waited for him.
    if(p.actor.player.position.y<=MAP_Z_LOW_LIMIT){if(!p.mission)return false;this.recoverFallen(p);return true;}
    if(!this.canDeleteWorldPed(p))return true;
    const visible=this.onScreen(p),d=Math.hypot(p.actor.player.position.x-player.x,p.actor.player.position.z-player.z);
    // A dead ped fades out after 30 s; a ped faded to nothing goes.
    // CPopulation::ManagePed: sooner during a gang war (8 s).
    if(p.deathState==='dead'&&(p.deadTime>30||this.gangWarFighting?.()&&p.deadTime>8))p.fadeOut=true;
    if(p.fadeOut&&p.alpha<=0)return false;
    // ManagePed's last step is skipped in the sniper and camera modes and while the camera looks aside or behind.
    const type=pedTypeInfo(p),removal=(d*(p.removalDistanceMultiplier??1)-(type.gang!==undefined?30:0))/pcdm;
    // bCullExtraFarAway (set-piece cops and the criminals they chase) stretches the far cull from 54.5 to 65.
    if(removal>=(p.cullExtraFarAway?65:54.5)){if(visible){p.fadeOut=true;return true;}return false;}
    if(removal<=25||visible){
     p.neededUntil=clock+(type.officer?10:4);
     return true;
    }
    return clock<=p.neededUntil||!!this.cameraKeepsPeds?.();
   })();if(!keep)this.remove(p);return keep;});
   if(this.networkActive&&!this.networkHost)return;
   const catalog=this.catalog,creationBlocked=!!this.ambientCreationBlocked?.();
  if(gameFrames>0&&(!this.networkActive||this.networkHost)&&this.canStreamPopulationModels(creationBlocked)){
    const zone=this.pedZone?.();
    if(zone){
     this.roster??=new ZonePedRoster(catalog.popcycleGroups);
     this.gangRoster??=new GangPedRoster(catalog.gangs);
     // StreamVehiclesAndPeds_Always may skip changing which gangs are needed; StreamZoneModels still rotates their pair.
     const needed=this.gangResidencyBlocked?.()?undefined:this.gangsNeeded?.(player.x,player.z)??0;
     if(needed!==undefined)this.streamGangCars?.(needed);
     if(this.gangRoster.update(needed,0)){
      for(let gang=0;gang<ZONE_GANG_COUNT;gang++)for(const model of this.gangRoster.resident(gang))this.requestGangCharacter(catalog,model);
     }
    }
    if(!this.populationStreamingBusy()){
     void this.requestAmbientDealer();
     if(zone&&!populationThemeActive()&&this.roster&&this.gangRoster){
      let modelReferences:Map<string,number>|undefined;
      this.roster.update(zone,gameFrames,name=>(modelReferences??=this.populationModelReferences()).get(name.toLowerCase())??0);
      if(this.gangRoster.update(undefined,gameFrames)){
       for(let gang=0;gang<ZONE_GANG_COUNT;gang++)for(const model of this.gangRoster.resident(gang))this.requestGangCharacter(catalog,model);
      }
     }
    }
   }
   if(this.framesUntilInitialPopulation>0){
    this.framesUntilInitialPopulation=Math.max(0,this.framesUntilInitialPopulation-gameFrames);
    if(this.framesUntilInitialPopulation>0)return;
   }
   // Native Update makes one regular AddToPopulation call per frame. Serialize browser asset work
   // and back off only when no placement fits, to avoid repeatedly scanning the same empty band.
   if(gameFrames<=0||this.busy||now<this.nextCheck||creationBlocked)return;
   if(!this.initialPopulationPending&&this.people.length>=(this.limits?.()?.total??26))return;
   this.busy=true;
   let filled=false;
   // The original populates once the zone's popcycle data and streamed models exist: with a fleet providing the
   // targets and the zone, wait for them (the first seconds used to fill the street with fallback-dressed
   // civilians and turf parties before the targets arrived).
   const hold=!!(this.pedTargets&&!this.pedTargets()||this.pedZone&&this.pedZone()&&!this.roster?.loaded.length);
   void catalog.loadAround(player.x,player.z).then(async()=>{
    if(this.disposed||hold||this.ambientCreationBlocked?.())return;
    const center=this.populationCenter();
    const initial=this.initialPopulationPending;
    const followUpAttractor=async(created:boolean)=>{
     if(!created)return;
     filled=true;
     if(!initial&&!this.disposed)await this.spawnAtAttractor(this.populationCenter());
    };
    this.initialPopulationPass=initial;
    // CPopulation::Update's creation bands: a spot the camera sees takes the on-screen band (42.5-50.5 at PCDM 1),
    // a hidden one the off-screen band (15-25); the ped fades in either way.
    const pcdm=this.pcdm(),on=initial?initialSpawnBand(pcdm):onscreenSpawnBand(pcdm),off=initial?on:offscreenSpawnBand(pcdm);
    const minD=Math.min(on.min,off.min),maxD=Math.max(on.max,off.max);
    // Shuffle candidate nodes across both the offscreen (15-25 m) and visible far (42.5-50.5 m) creation bands so
    // street peds fade in naturally ahead of the player as well as behind, instead of clumping exclusively behind.
    const band:{node:PathNode;d:number}[]=[];
    for(const a of catalog.areas.values())for(const n of a.nodes){const d=Math.hypot(n.position[0]-center.x,-n.position[1]-center.z);if(d<maxD&&d>minD&&this.allowed(n))band.push({node:n,d});}
    const checkedEmptyBand=initial&&band.length===0&&[-maxD,maxD].every(dx=>[-maxD,maxD].every(dz=>catalog.hasArea(center.x+dx,center.z+dz)));
    for(let i=band.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[band[i],band[j]]=[band[j],band[i]];}
    let reachedPopulationCap=false;
    for(const {node} of initial?band.slice(0,100):band){
     const desiredOfficers=this.footOfficerLimit(),officer=!!catalog.officer&&this.people.filter(p=>p.officer&&p.health>0).length<desiredOfficers;
     const cap=this.limits?.()??{civilians:18,total:26};
     if(this.people.length>=cap.total){reachedPopulationCap=true;break;}
     if(officer&&!this.populationAllows('cop'))continue;
    const x=node.position[0],z=-node.position[1];
    if(officer&&Math.hypot(x-center.x,z-center.z)<35)continue;
    // Wanted fillers keep the browser's hidden 35-unit rule; ambient cops use the normal population bands.
    if(!this.populationSpawnInBand({x,y:node.position[2]+1,z},officer))continue;
    // CPopCycle::FindNewPedType: the type whose popcycle target exceeds its living count by the most (the fleet
    // provides the targets; without them the turf rolls below stand in). Cops come from the popcycle's cop column
    // less the living cops, refused during a gang war, under SET_CREATE_RANDOM_COPS off, or in a no-cops zone.
    const targets=officer?undefined:this.pedTargets?.();
    if(targets){
     // CPed registers on construction and unregisters on destruction, not on death or mission ownership.
     const {counted,byGang}=this.populationCounts();
     const order=newPedTypeOrder(targets,counted,Math.random,{cops:!!targets.noCops||!!this.gangWarFighting?.()||!!this.dontCreateRandomCops?.(),gangs:!this.gangTurf||!!this.dontCreateRandomGangMembers?.(),onlyGangs:!!this.onlyCreateRandomGangMembers?.()});
     if(!order.length)break;
     let produced=false;
     for(const type of order){
      if(!this.populationAllows(type))continue;
      if(type==='cop'){
       // ChoosePolicePedOccupation: the city's cop (COP_TYPE_CITYCOP), on foot with the pistol, wandering his beat.
       const model=this.copModel?.();
       if(!model||!catalog.hasModel(model))continue;
       if(this.people.length<cap.total){const position=this.populationSpawnPosition(x,z,node.position[2]+3);
        if(position&&!this.people.some(p=>Math.hypot(p.actor.player.position.x-x,p.actor.player.position.z-z)<5)){
         const id=await this.spawnOfficer(model,22,position,this.sim.player.heading,undefined,60,false,undefined,undefined,cop=>{this.chooseTarget(cop);this.faceWanderTarget(cop);},
          ()=>this.copModel?.()===model&&this.populationAllows('cop')&&this.populationSpawnInBand({x,y:position.y+1,z},false)&&!!this.populationSpawnPosition(x,z,node.position[2]+3));
         if(this.disposed)return;
         await followUpAttractor(id!==false);
        }
       }
       produced=true;break;
      }
      if(type==='gang'){
       const gang=CHEATS.isActive('gangLand')?Math.floor(Math.random()*ZONE_GANG_COUNT):gangToCreateMembersOf(targets.gangStrengths,byGang,targets.gangs);
       // CGangs::ChooseGangPedModel: only a resident (streamed) member model; none loaded gives no ped of the type.
       if(gang<0||!this.gangResident(gang).length)continue;
       const size=gangPartySize(Math.floor(Math.random()*100));
       if(size>0&&this.people.length+size<=cap.total)await followUpAttractor(await this.spawnGangParty(gang,size,node,center));
       produced=true;break;
      }
      if(type==='dealer'){
       const dealer=this.ambientDealerModel();
       if(!dealer)continue;
       await followUpAttractor(this.spawnDealer(node,center,dealer));
       produced=true;break;
      }
      if(type==='civilian'){if(this.noCivilians())continue;break;}
     }
     if(this.disposed)return;
     if(filled&&!initial)break;
     if(produced)continue;
     if(!order.includes('civilian')||!this.populationAllows('civilian'))continue;
    }
    // Turf gangs claim the node first (CPopulation gang-density roll): the
    // party holds formation instead of joining the civilian round-robin.
    else if(!officer){
     const turf=this.dontCreateRandomGangMembers?.()?undefined:this.gangTurf?.(x,z);
     if(turf&&turf.gang>=0&&turf.gang<10&&Math.random()*255<turf.strength){
      const size=gangPartySize(Math.floor(Math.random()*100));
      if(size>0&&this.people.length+size<=cap.total)await followUpAttractor(await this.spawnGangParty(turf.gang,size,node,center));
      if(this.disposed)return;
      if(filled&&!initial)break;
      continue;
     }
     // Corner dealers loiter on dealer turf instead of wandering past it.
     const dealerStrength=this.dealerTurf?.(x,z)??0;
     if(dealerStrength>0&&Math.random()*255<dealerStrength){
      const dealer=this.ambientDealerModel();
      if(dealer){
       await followUpAttractor(this.spawnDealer(node,center,dealer));
       if(this.disposed)return;
       if(filled&&!initial)break;
       continue;
      }
     }
     if(!this.populationAllows('civilian'))continue;
    }
    if(this.people.some(p=>Math.hypot(p.actor.player.position.x-x,p.actor.player.position.z-z)<5))continue;
    if(!this.populationSpawnPosition(x,z,node.position[2]+3))continue;
    const modelIndex=this.nextId%catalog.models.length;
    const zone=this.pedZone?.();
    const ineligible=(name:string)=>name.toLowerCase()==='male01'||!catalog.hasModel(name)||this.rainSkip()?.(name)===true;
    const resident=officer?undefined:this.chooseCivilian(ineligible);
    // FindNewPedType rejects a failed civilian selection; use bundled models only without a native zone.
    if(!officer&&zone&&!resident)continue;
    let source=officer?catalog.officer!:catalog.models[modelIndex],speeds=officer?catalog.officerSpeeds??{walk:NATIVE_PED_WALK_SPEED,run:NATIVE_PED_RUN_SPEED,sprint:NATIVE_PED_SPRINT_SPEED}:catalog.modelSpeeds[modelIndex]??{walk:NATIVE_PED_WALK_SPEED,run:NATIVE_PED_RUN_SPEED,sprint:NATIVE_PED_SPRINT_SPEED};
    let stats=officer?catalog.officerStats??{attack:1,defend:1}:catalog.modelStats[modelIndex]??{attack:1,defend:1},modelRef:number|string=officer?'lapd1':modelIndex;
    if(resident){
     try{const built=await Promise.all([catalog.character(resident),catalog.characterSpeeds(resident),catalog.characterStats(resident)]);source=built[0];speeds=built[1];stats=built[2];modelRef=resident;}
     catch(error){if(!this.disposed)this.error=`Civilian pedestrian ${resident}: ${String(error)}`;if(zone)continue;}
     if(this.disposed)return;
     if(zone&&(!this.canPublishZoneCivilian(resident,zone)||ineligible(resident)))continue;
    }
    const position=this.populationSpawnPosition(x,z,node.position[2]+3);
    if(!position||!this.populationAllows(officer?'cop':'civilian')||!this.populationSpawnInBand({x,y:position.y+1,z},officer))continue;
    const p=this.createPed({position,heading:this.sim.player.heading,source,officer,node,weapon:officer?catalog.weapon:undefined,speed:speeds.walk,speeds,stats,modelRef});
    this.armForCheats(p);this.chooseTarget(p);this.faceWanderTarget(p);
    // CPopulation::Update: every successful AddToPopulation is followed by GeneratePedsAtAttractors for one ped.
    await followUpAttractor(true);if(this.disposed)return;
    if(!initial)break;
   }
   if(initial){
    const usedAttractor=await this.spawnAtAttractor(this.populationCenter());
    filled=filled||usedAttractor;
    // An empty loaded band or full population ends the batch; missing collision or assets can still retry.
    if(filled||checkedEmptyBand||reachedPopulationCap)this.initialPopulationPending=false;
   }
  }).catch(e=>{this.error=String(e);}).finally(()=>{
   if(!filled)this.nextCheck=Math.max(this.nextCheck,this.clock*1000+250);
   this.initialPopulationPass=false;this.busy=false;
  });
 }
   /** The popcycle zone type, city and group percentages the civilian roster streams for (fleet provider). */
   pedZone?:()=>PedZoneGroups|undefined;
   private canPublishZoneCivilian(model:string,selectedZone:PedZoneGroups){
    const zone=this.pedZone?.();
    return !!zone&&zone.zoneType===selectedZone.zoneType&&zone.city===selectedZone.city&&
     (populationThemeActive()||raceAllowed(model,zone.races))&&!!this.roster?.loaded.includes(model);
   }
   private roster?:ZonePedRoster;
   /** The update clock in seconds (the `now` of update), for m_nTimeTillWeNeedThisPed. */
   private clock=0;
   /** The player's vehicle speed on the plane in game units a frame (m/s over 50), 0 on foot: CPopulation::
    * PedCreationDistMultiplier stretches the creation and removal bands up to 1.5× at speed. */
   playerVehicleSpeed?:(includeVertical?:boolean)=>number;
   private pcdm(){return pedCreationDistMultiplier(this.playerVehicleSpeed?.()??0);}
   /** CPlayerPed's own LookAtInterestingEntities: CJ glances at a street ped within 15 units, 1 frame in 100. */
   private playerLook?:LookAtTask;private playerLookTarget?:Pedestrian;private playerLookPoint?:{x:number;y:number;z:number};
   private playerLookCorpse=false;
   playerCorpseLookBlocked?:()=>boolean;
   private lookAtDeadPedAsPlayer(dead:Pedestrian){
    const view=this.playerView();
    if(!view||view.aimLooking||this.playerLook||this.playerCorpseLookBlocked?.())return;
    const {position,heading,health}=this.sim.player,b=dead.actor.player.position;
    if(health<=0)return;
    const dx=b.x-position.x,dy=b.y-position.y,dz=b.z-position.z,horizontal=dx*dx+dz*dz;
    if(horizontal>=.75**2||horizontal+dy*dy>64||dx*Math.sin(heading)+dz*Math.cos(heading)<0)return;
    this.playerLookAtPed(dead,.5);
    this.playerLookCorpse=true;
   }
   get playerLookBlend(){return this.playerLook?.blend??0;}
   /** CTaskSimpleTriggerLookAt on the player's own ped: his head turns to the ped for the task's time. */
   playerLookAtPed(target:Pedestrian,seconds:number){this.playerLookTarget=target;this.playerLookPoint=undefined;this.playerLookCorpse=false;this.playerLook=startLookAt(this.clock*1000,seconds*1000);}
   /** TASK_LOOK_AT_COORD on the player: the head looks at a point (renderer space) for `seconds`. */
   playerLookAtPoint(point:{x:number;y:number;z:number},seconds:number){this.playerLookTarget=undefined;this.playerLookPoint={...point};this.playerLookCorpse=false;this.playerLook=startLookAt(this.clock*1000,seconds*1000);}
   private stepPlayerLook(dt:number,clock:number){
    const view=this.playerView();if(!view)return;
    const pl=this.sim.player.position,nowMs=clock*1000;
    // The aim's LookAt (priority 3) takes over the chain's one look task, so the glance is gone rather than waiting.
    if(view.aimLooking)this.clearPlayerLookAt();
    else if(this.playerLook){
     const target=this.playerLookTarget,point=this.playerLookPoint;
     if(!stepLookAt(this.playerLook,nowMs,dt*1000)||!point&&(!target||!this.playerLookCorpse&&target.health<=0||!this.people.includes(target)))this.clearPlayerLookAt();
    }else if(this.frameDue&&this.sim.player.health>0&&shouldStartLookAt(true,false,Math.random)){
     const near=this.people.filter(p=>p.health>0&&p.down===0&&Math.hypot(p.actor.player.position.x-pl.x,p.actor.player.position.z-pl.z)<=LOOK_AT_RANGE);
     if(near.length){this.playerLookTarget=near[Math.floor(Math.random()*near.length)];this.playerLook=startLookAt(nowMs,lookAtDurationMs(Math.random));}
    }
    const t=this.playerLookTarget?.actor.player.position,point=this.playerLookPoint;
    const corpseHead=this.playerLookCorpse?this.playerLookTarget?.view.bonePosition(5):undefined;
    view.setHeadLook(this.playerLook&&point?new Vector3(point.x,point.y,point.z):this.playerLook&&t?corpseHead??new Vector3(t.x,t.y+(this.playerLookCorpse ? .2 : .9),t.z):undefined,this.playerLook?.blend??0);
   }
   /** CWaterLevel::GetWaterLevel at a native point (main wires the water), for CPed::ProcessBuoyancy. */
   waterLevel?:(x:number,y:number,z?:number,touchingWater?:boolean)=>number|undefined;
  /** The area the camera is in, which decides whether a ped with an area of its own is drawn. */
  visibleArea?:()=>number;
  /** CEntity::IsInCurrentArea includes area 13 in every scene. */
  private inVisibleArea(p:Pedestrian,area:number|undefined){
   return area===undefined||inArea(p.areaCode,area);
  }
  /** STAT_CITY_UNLOCKED (181): MakeThisPedJoinOurGroup refuses every recruit while it is 1 or 2. */
  cityUnlocked?:()=>number;
  /** The rows a script has written for a decision maker, by the slot a ped wears. */
  scriptDecisionMaker?:(slot:number)=>DecisionMaker|undefined;
   /** The placed 2dfx ped attractors within a radius of a native point (the installed scene provides them). */
   attractorsNear?:(x:number,y:number,radius:number,ownerHeight?:number)=>WorldAttractor[];
   busPassengerDoor?:(car:WorldCar)=>NativeV3|undefined;
   busEntryAnchor?:(car:WorldCar,multiplier:number)=>NativeV3|undefined;
   busEntryClips?:(car:WorldCar,doorHeightAbovePed:number)=>Promise<BusEntryClips>;
   busPassengerSeat?:(car:WorldCar)=>number|undefined;
   playerRidesBus?:(car:WorldCar)=>boolean;
   private readonly busDoorUsers=new WeakMap<WorldCar,Pedestrian>();
   private readonly busOccupiedSeats=new WeakMap<WorldCar,Set<number>>();
   busSeatTaken(car:WorldCar,seat:number){return this.busOccupiedSeats.get(car)?.has(seat)??false;}
   busDoorInUse(car:WorldCar){
    const p=this.busDoorUsers.get(car);
    const boarding=p?.attract?.bus?.car===car?p.attract.bus.boarding:undefined;
    return !!(boarding&&!boarding.finishing&&p&&!p.order&&p.health>0&&p.down===0);
   }
   spawnAttractorsNear?:(x:number,y:number,radius:number,ownerHeight?:number)=>WorldAttractor[];
   pedPlacementSurface?:(collider:RAPIER.Collider)=>boolean;
   seatedPedOrigins?:()=>Iterable<{x:number;y:number;z:number}>;
   mapAttractorExists?:(key:string)=>boolean;
   /** CPedAttractorManager's attractors: one queue per placed effect a ped has registered with. */
   private attractorQueues=new Map<string,AttractorQueue>();
   /** The last GeneratePedsAtAttractors attempt, for the dev state. */
   private attractorDebug:{near:number;candidates:number;outcome:string}={near:0,candidates:0,outcome:'untried'};
   applyEntryExitPedRoster(door:string,area:number){
    const catalog=this.catalog;
    if(!catalog)return;
    this.roster??=new ZonePedRoster(catalog.popcycleGroups);
    this.roster.applyDoor(door,area===0);
   }
   async applyPopulationTheme(theme:PopulationTheme){
    const catalog=this.catalog??await this.catalogLoad;
    if(!catalog||this.disposed)return;
    this.roster??=new ZonePedRoster(catalog.popcycleGroups);
    this.roster.applyPopulationTheme(theme);
   }
   private interiorCivilianModel(catalog:Catalog,atAttractor=false){
    const rainSkip=this.rainSkip();
    return this.chooseCivilian(name=>{
     const type=catalog.pedModelStats(name).pedType;
     return name.toLowerCase()==='male01'||!catalog.hasModel(name)||atAttractor&&!catalog.onFoot(name)||
      /^(COP|GANG[0-9]+|DEALER|MEDIC|FIREMAN|CRIMINAL|BUM|PROSTITUTE)$/i.test(type??'')||!!rainSkip?.(name);
    },false);
   }
   /** PopulateInterior: a one-shot fill, roughly 95% at attractors first, then at most 25 placement attempts. */
   async populateInterior(center:{x:number;y:number;z:number},area:number,count:number,policeStation:boolean,canPublish:()=>boolean){
    const catalog=this.catalog;
    if(!catalog||area===0||center.y<900||count<=0)return 0;
    const active=()=>!this.disposed&&canPublish();
    let created=await this.spawnAttractorBatch(center,Math.floor(count*19/20),{area,policeStation,canPublish:active});
    // The native attempt budget tests the remaining count for nonzero, even after an attractor overfill.
    for(let i=0;i<25&&created!==count&&active();i++){
     const angle=Math.random()*Math.PI*2,radius=1.5+Math.random()*8.5;
     const x=center.x+Math.sin(angle)*radius,z=center.z+Math.cos(angle)*radius;
     const position=()=>this.populationSpawnPosition(x,z,center.y+1.8,3);
     const clear=(at:{x:number;y:number;z:number})=>!this.people.some(p=>(p.areaCode??area)===area&&Math.hypot(p.actor.player.position.x-x,p.actor.player.position.y-at.y,p.actor.player.position.z-z)<1)
      &&!this.sim.world.castRay(new RAPIER.Ray({...center,y:center.y+.8},{x:Math.sin(angle),y:0,z:Math.cos(angle)}),radius,true,RAPIER.QueryFilterFlags.ONLY_FIXED|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
     const at=position();if(!at||!clear(at))continue;
     const targets=this.pedTargets?.();
     if(!targets||this.pedZone&&!this.pedZone())continue;
     const stationOfficer=policeStation&&Math.random()<.7;
     const officer=stationOfficer?this.copModel?.():undefined;
     if(officer){
      const id=await this.spawnOfficer(officer,WEAPON.pistol,at,angle,undefined,60,false,undefined,undefined,p=>{
       p.decisionMaker=7;p.areaCode=area;p.interiorWander={retryAt:0};p.target=undefined;
      },()=>active()&&!!position()&&clear(at),'interior');
      if(id!==false)created++;
      continue;
     }
     if(stationOfficer||!newPedTypeOrder(targets,this.populationCounts().counted,Math.random,{cops:true,gangs:true,dealers:true}).includes('civilian'))continue;
     const model=this.interiorCivilianModel(catalog);if(!model||model.toLowerCase()==='male01')continue;
     const [source,speeds,stats]=await Promise.all([catalog.character(model),catalog.characterSpeeds(model),catalog.characterStats(model)]);
     if(!active())break;
     if(this.rainSkip()?.(model))continue;
     const refreshed=position();if(!refreshed||!clear(refreshed))continue;
     const p=this.createPed({position:refreshed,heading:angle,source,officer:false,speed:0,speeds,stats,modelRef:model});
     if(catalog.animGroupOf(model)==='jogger'&&!this.setAnimGroup(p,'man'))this.error=`Interior pedestrian ${model}: missing man walkcycle.`;
     p.decisionMaker=7;p.areaCode=area;p.interiorWander={retryAt:0};this.armForCheats(p);created++;
    }
    return created;
   }
   /** CPopulation::GeneratePedsAtAttractors for one ped: a free attractor of a supported type in the creation band
    * (42.5 to 50.5 units on screen, 15 to 25 off it), ATMs, seats and bus stops between 9:00 and 20:00, a roster
    * model that may stand on foot and is no dealer, medic, fireman, criminal, bum or prostitute; the ped is placed
    * 0.02 units along the effect's forward direction facing its use direction and uses it at once. */
   private async spawnAtAttractor(center:{x:number;y:number;z:number}){
    return (await this.spawnAttractorBatch(center,1))>0;
   }
   private async spawnAttractorBatch(center:{x:number;y:number;z:number},budget:number,interior?:{area:number;policeStation:boolean;canPublish:()=>boolean}){
    const catalog=this.catalog,roster=this.roster,near=this.spawnAttractorsNear??this.attractorsNear;
    if(!catalog||!near||!roster&&!interior||budget<=0)return 0;
    const canPublish=interior?.canPublish??(()=>this.populationAllows('civilian'));
    if(!canPublish())return 0;
    const onMax=interior?150:onscreenSpawnBand(this.pcdm()).max;
    const inBand=(point:{x:number;y:number;z:number})=>interior
     ?Math.hypot(point.x-center.x,point.y-center.y,point.z-center.z)<=onMax
     :this.attractorSpawnInBand(point);
    const ownerInRange=({entityOrigin}:WorldAttractor)=>{
     if(!entityOrigin)return true;
     const focus=interior?center:this.populationCenter(),[x,y,z]=entityOrigin;
     return Math.hypot(x-focus.x,y+focus.z,z-focus.y)<=onMax;
    };
    const eligible=(a:WorldAttractor)=>{
     if(!ownerInRange(a)||!isEnabledAttractor(a)||!(a.type===PED_ATTRACTOR.triggerScript||ATTRACTOR_TYPES.has(a.type)))return false;
     const hour=Math.floor(this.sim.timeMinutes/60)%24;
     if((a.type===PED_ATTRACTOR.atm||a.type===PED_ATTRACTOR.seat||a.type===PED_ATTRACTOR.stop)&&(hour<9||hour>=20))return false;
     return inBand({x:a.position[0],y:a.position[2],z:-a.position[1]});
    };
    const effects=near(center.x,-center.z,onMax,center.y),entities=new Map<string,WorldAttractor[]>();
    for(const a of effects){
     if(!ownerInRange(a))continue;
     const key=a.entityKey??a.key,group=entities.get(key);
     if(group)group.push(a);else entities.set(key,[a]);
    }
    this.attractorDebug={near:effects.length,candidates:effects.filter(eligible).length,outcome:'none'};
    let created=0,decisionMaker=interior?7:2;
    // GetRandom2dEffect draws even for a single free effect, before generation checks time, flags and distance.
    for(let pass=0;pass<12;pass++)for(const group of entities.values()){
     const free=group.filter(a=>(a.objectHandle!==undefined||this.mapAttractorExists?.(a.key)!==false)&&
      (a.type===PED_ATTRACTOR.triggerScript?!this.mapAttractorOccupied?.(a.key):(this.attractorQueues.get(a.key)?.hasEmptySlot??true))).slice(0,32);
     if(!free.length)continue;
     let a=free[Math.floor(Math.random()*free.length)];
     if(!eligible(a)||!this.attractorTailArrived(a.key))continue;
     const cop=interior?.policeStation&&Math.random()<.7?this.copModel?.():undefined;
     const officer=cop&&attractorAllowsModel(a.scriptName??'',cop,'COP')?cop:undefined;
     const trigger=a.type===PED_ATTRACTOR.triggerScript;
     // GeneratePedsAtAttractors updates the decision maker for the rest of this batch.
     if(officer)decisionMaker=1;
     const rainSkip=this.rainSkip();
     const zone=interior?undefined:this.pedZone?.();
     if(!interior&&this.pedZone&&!zone)continue;
     const model=officer??(interior?this.interiorCivilianModel(catalog,true):this.chooseCivilian(name=>{
      const type=catalog.pedModelStats(name).pedType;
      return name.toLowerCase()==='male01'||!catalog.hasModel(name)||!catalog.onFoot(name)||!!rainSkip?.(name)||
       !populationThemeActive()&&!raceAllowed(name,zone?.races)||
       /^(DEALER|MEDIC|FIREMAN|CRIMINAL|BUM|PROSTITUTE)$/i.test(type??'');
     }));
     if(!model||model.toLowerCase()==='male01'||!catalog.hasModel(model)||!officer&&!catalog.onFoot(model)){this.attractorDebug.outcome=`model:${model}`;continue;}
     if(!canPublish())return created;
     const [source,speeds,stats,armed]=await Promise.all([catalog.character(model),catalog.characterSpeeds(model),catalog.characterStats(model),officer?catalog.armedWith(WEAPON.pistol,true):undefined]);
     if(!canPublish())return created;
     if(!officer&&this.rainSkip()?.(model))continue;
     if(zone&&!this.canPublishZoneCivilian(model,zone))continue;
     if(a.objectHandle!==undefined){
      const focus=interior?center:this.populationCenter();
      const current=near(focus.x,-focus.z,onMax,focus.y).find(e=>e.key===a.key&&e.objectHandle===a.objectHandle&&e.model===a.model);
      if(!current)continue;
      a=current;
     }else if(this.mapAttractorExists?.(a.key)===false)continue;
     if(!eligible(a))continue;
     if(trigger&&this.mapAttractorOccupied?.(a.key))continue;
     // The queue is read after the model loads: while it loaded the queue may have emptied and gone, or a passer-by
     // may have joined or begun a fresh one, and writing back a queue read before would orphan them.
     const queued=this.attractorQueues.get(a.key);
     if(queued&&!matchesAttractorOwner(queued,a))continue;
     const queue=queued??new AttractorQueue(a);
     if(!queue.hasEmptySlot||!this.attractorTailArrived(a.key))continue;
     if(this.pedAtEffect(a.position))continue;
     const slot=queue.nextSlot(),slotPos=queue.slotPosition(slot),atUsePoint=slot===0&&a.type!==PED_ATTRACTOR.shelter;
     const x=slotPos[0]+(atUsePoint?a.forwardDir[0]*.02:0),z=-(slotPos[1]+(atUsePoint?a.forwardDir[1]*.02:0)),
      y=slotPos[2]+(atUsePoint?a.forwardDir[2]*.02:0);
     // AddPedAtAttractor places at the effect; the node only seeds wandering after use.
     const node=interior?undefined:this.nearestNode({x,z});
     const ground=pedPlacementGround(this.sim.world,{x,y,z},this.sim.playerCollider,this.pedPlacementSurface);
     if(ground===undefined)continue;
     const position={x,y:ground,z},heading=queue.slotHeading(slot);
     const p=this.createPed({position,heading,source,officer:!!officer,node,speed:0,speeds,stats,weapon:armed,modelRef:model,gunAccuracy:officer?60:undefined});
     p.decisionMaker=decisionMaker;
     if(interior){p.areaCode=interior.area;p.interiorWander={retryAt:0};}
     if(officer)p.shootingRate=30;
     this.armForCheats(p);
     if(trigger){
      if(!officer||!this.law?.level)this.onMapAttractorNotice?.(p,a,true);
     }
     // A station's model selection can create a cop here, but EventAttractor only lets cops use scripted triggers.
     else if(!officer){
      this.attractorQueues.set(a.key,queue);queue.register(p.id);this.moveAttractorQueue(queue,queue.arrive(p.id));
      if(!queue.atHead(slot))p.attract={key:a.key,type:a.type,phase:'wait',time:0,until:Infinity,heading,slot,startAt:0};
      else this.useArrivedAttractor(p,queue,a.type,heading,slot);
     }
     p.actor.player.heading=heading;
     this.attractorDebug.outcome=`spawned:${a.key}:${slot}`;
     created++;
     // Native breaks only the owner scan. Exterior passes stop after one success;
     // an interior pass stops at equality but later passes can exceed the target.
     if(!interior||created===budget)break;
    }
    return created;
   }
   /** HasQueueTailArrivedAtSlot: the sole user must be using the effect; otherwise the tail waits at its assigned slot. */
   private attractorTailArrived(key:string){
    const queue=this.attractorQueues.get(key);
    if(!queue)return true;
    const size=queue.queueSize,tail=size?queue.peds[size-1]:undefined;
    if(tail===undefined)return true;
    const use=this.people.find(p=>p.id===tail)?.attract;
    if(!use||use.key!==key)return false;
    return size===1||use.type===PED_ATTRACTOR.shelter?use.phase!=='go'&&use.phase!=='wait':use.phase==='wait'&&use.slot===size-1;
   }
   private pedAtEffect([x,y,z]:WorldAttractor['position']){
    const near=(p:{x:number;y:number;z:number},lift=0)=>Math.hypot(p.x-x,p.y+lift-z,p.z+y)<=.015;
    if(near(this.sim.player.position,1)||this.people.some(p=>near(p.actor.player.position,1)))return true;
    for(const p of this.seatedPedOrigins?.()??[])if(near(p))return true;
    return false;
   }
   /** CTaskComplexUseAttractor::CreateFirstSubTask: the use task for the attractor type. Seats and steps sit down,
    * idle (40% for 15 to 60 s, otherwise the native default task time) and stand up (CTaskSimpleSitDown/SitIdle/StandUp:
    * steps on the attractors block's Stepsit_in/loop/out, seats on SEAT_down/idle/up); ATMs run the ATM clip once
    * and pay 20 + 20 × [0, 50); bus stops scan once for a stopped bus; shop windows hold 3 to 6 s and
    * pizza counters 6 to 12 s. */
   private sitClips(type:number){return type===PED_ATTRACTOR.step?{down:'stepsit_in',idle:'stepsit_loop',up:'stepsit_out'}:{down:'seat_down',idle:'seat_idle',up:'seat_up'};}
   private beginAttractor(p:Pedestrian,key:string,type:number,heading:number,slot=0){
    const seconds=(a:number,b:number)=>a+Math.random()*(b-a);
    if(type===PED_ATTRACTOR.seat||type===PED_ATTRACTOR.step){
     // CTaskComplexSitDownThenIdleThenStandUp's first subtask is CTaskSimpleStandStill(100): a tenth of a second before
     // the sit-down clip starts.
     const idleSeconds=Math.random()<.4?(15000+Math.floor(Math.random()*45000))/1000:DEFAULT_SEATED_TASK_SECONDS;
     p.attract={key,type,phase:'presit',time:0,until:.1,heading,slot:0,startAt:0,idleSeconds,instantSit:p.flags?.stayInSamePlace};
    }else if(type===PED_ATTRACTOR.atm){
     p.attract={key,type,phase:'use',time:0,until:p.view.reactionDuration('atm')??4,heading,slot:0,startAt:0};
     if(p.view.hasReaction('atm'))p.view.playReaction('atm');
    }else{
     // CTaskComplexWaitForDryWeather stands still 1000 ms at a time while CWeather::Rain is 0.2 or more.
     const until=type===PED_ATTRACTOR.shelter?1:type===PED_ATTRACTOR.stop?0:type===PED_ATTRACTOR.pizza?seconds(6,12):seconds(3,6);
     p.attract={key,type,phase:'stand',time:0,until,heading,slot,startAt:0};
    }
    p.actor.player.heading=heading;
   }
   /** CTaskComplexGoToAttractor's arrival (BroadcastArrival): the head uses the effect, the others wait in line. */
   private arriveAttractor(p:Pedestrian){
    const a=p.attract!,queue=this.attractorQueues.get(a.key);
    if(!queue){p.attract=undefined;this.chooseTarget(p);return;}
    if(queue.slotOf(p.id)<0){p.attract=undefined;this.chooseTarget(p);return;}
    this.moveAttractorQueue(queue,queue.arrive(p.id));
    const slot=queue.slotOf(p.id);
    if(queue.atHead(slot))this.useArrivedAttractor(p,queue,a.type,a.heading,slot);
    else{a.phase='wait';a.goal=undefined;a.slot=slot;a.time=0;a.until=Infinity;}
   }
   private useArrivedAttractor(p:Pedestrian,queue:AttractorQueue,type:number,heading:number,slot:number){
    const key=queue.effect.key;
    this.beginAttractor(p,key,type,heading,slot);
    if(type===PED_ATTRACTOR.shelter)this.moveAttractorQueue(queue,queue.redirectShelterApproaches(this.shelteredAt(key)));
   }
   /** CTaskComplexUseEffect::MakeAbortable (iOS 0x1003c2ed0): a collision with a still ped or player near the
    * destination can cancel the approach. Stationary pedestrians in neighbouring queue slots don't block it. */
   private attractorApproachBlocked(point:{x:number;z:number},hits:ReadonlySet<number>){
    const near=(at:{x:number;z:number})=>(at.x-point.x)**2+(at.z-point.z)**2<2.25;
    const player=this.sim.player;
    if(hits.has(this.sim.playerCollider.handle)&&player.speed<.1&&near(player.position))return true;
    for(const p of this.people){
     if(hits.has(p.collider.handle)&&p.health>0&&this.moveState(p)===PEDMOVE.still&&near(p.actor.player.position))return true;
    }
    return false;
   }
    private stepBusStop(p:Pedestrian,dt:number,cars:Iterable<WorldCar>){
     const a=p.attract!,q=p.actor.player.position;
     const usable=(car:WorldCar)=>!car.disposed&&!car.wrecked&&this.busPassengerSeat?.(car)!==undefined;
     if(!a.bus&&this.busPassengerDoor){
      if(!p.vehicleScanner)return {x:0,z:0}; // Freshly published peds scan before their first bus task.
      const match=p.vehicleScanner.entities.find((car):car is WorldCar=>car instanceof WorldCar&&
       !!(car.modelFlags&MODEL_FLAG.bus)&&usable(car)&&isStoppedForBusBoarding(car.body.linvel()));
      if(match)a.bus={car:match,remaining:CAR_DOOR_SEEK_SECONDS};
     }
     // WaitForBus finishes its scan immediately. Release the slot rather than entering a null vehicle.
     const bus=a.bus;if(!bus){this.leaveAttractor(p);return {x:0,z:0};}
     if(bus.boarding?.finishing)return {x:0,z:0};
     const {car}=bus;
     if(!usable(car)&&bus.boarding?.phase!=='falling'){this.leaveAttractor(p);return {x:0,z:0};}
     if(bus.boarding){
      const boarding=bus.boarding,{phase,clips}=boarding,door=DOOR.rightFront;
      if(!phase)return {x:0,z:0};
      if(phase==='falling'&&p.down>0)return {x:0,z:0};
      if(phase!=='stand'&&phase!=='falling'){
       const clip=clips?.[phase];if(!clip)return {x:0,z:0};
       boarding.time=Math.min(clip.clip.duration,boarding.time+dt);
       if(phase==='open'||phase==='closeInside'){
        car.animatePedDoor(door,phase,boarding.time,clip.group,level=>this.emitDoorSound(p,level));
       }
       if(boarding.time<clip.clip.duration)return {x:0,z:0};
       if(phase==='align'){this.beginBusGetIn(p,car,boarding);return {x:0,z:0};}
       if(phase==='locked'){
        boarding.phase='stand';
        return {x:0,z:0};
       }
       if(phase==='open'){
        car.openDoor(door,1);
        if(car.speed2D()>.1){this.fallFromBusDoor(p,car,boarding);return {x:0,z:0};}
        boarding.phase='getIn';boarding.time=0;
        return {x:0,z:0};
       }
       if(phase==='getIn'&&!car.doorMissing(door)&&!car.doors[door].closed){
        if(!(car.animGroup.special&VEHICLE_ANIM_SPECIAL.noCloseAfterIn)&&clips?.closeInside){
         boarding.phase='closeInside';boarding.time=0;
         return {x:0,z:0};
        }
        car.openDoor(door,0);
       }
       if(phase==='closeInside')car.openDoor(door,0);
      }
      // CarSetPedInAsPassenger takes the first free seat before WaitForBus flags removal.
      const seat=phase==='stand'||phase==='falling'?undefined:this.busPassengerSeat?.(car);
      let seats=this.busOccupiedSeats.get(car);
      if(seat!==undefined){
       if(!seats){seats=new Set();this.busOccupiedSeats.set(car,seats);}
       seats.add(seat);
       p.collider.setEnabled(false);
       p.view.root.visible=false;
       car.triggerArmedAlarm();
      }
      boarding.finishing=true;
      if(!car.disposed&&(car.occupied||this.playerRidesBus?.(car)))this.sim.busFaresCollected+=5;
      queueMicrotask(()=>{
       if(seat!==undefined)seats?.delete(seat);
       const index=this.people.indexOf(p);
       if(this.disposed||index<0)return;
       this.remove(p);
       this.people.splice(index,1);
      });
      return {x:0,z:0};
     }
     const door=this.busPassengerDoor?.(car);
     if(!bus.waitingForDoor)bus.remaining-=dt;
     if(!door||!bus.waitingForDoor&&(bus.remaining<=0||!carDoorInRange(q,car.body.translation()))){
      this.leaveAttractor(p);return {x:0,z:0};
     }
     const approach=bus.waitingForDoor?'reached':
      carDoorApproach(Math.hypot(door.x-q.x,door.z-q.z),q.y+PED_ORIGIN_HEIGHT-door.y,p.actor.player.speed*dt);
     if(approach==='missed'){this.leaveAttractor(p);return {x:0,z:0};}
     if(approach==='reached'){
      if(this.playerCarEntry?.isDoorInUse(car,DOOR.rightFront)||this.busDoorInUse(car)){
       bus.waitingForDoor=true;
       return {x:0,z:0};
      }
      const anchor=this.busEntryAnchor?.(car,1);
      if(!anchor){console.warn('Bus passenger entry could not start: missing right-front anchor');this.leaveAttractor(p);return {x:0,z:0};}
      const heightAbovePed=car.worldPoint(anchor).y-(q.y+PED_ORIGIN_HEIGHT);
      const boarding:BusBoarding={time:0};bus.boarding=boarding;
      this.busDoorUsers.set(car,p);
      const active=()=>!this.disposed&&p.attract===a&&!p.order&&p.health>0&&p.down===0&&this.people.includes(p);
      const fail=(reason:unknown)=>{if(active()){console.warn('Bus passenger entry could not start',reason);this.leaveAttractor(p);}};
      void this.busEntryClips?.(car,heightAbovePed).then(clips=>{
       if(!active())return;
       if(!usable(car)){this.leaveAttractor(p);return;}
       if(!clips.getIn){fail('Missing right-front entry animation');return;}
       for(const clip of Object.values(clips)){
        if(!clip)continue;
        p.view.installVehicleClips({[clip.key]:clip.clip});
        if(!p.view.hasVehicleClip(clip.key)){fail('Incompatible right-front entry animation');return;}
       }
       boarding.clips=clips;
       if(clips.align)boarding.phase='align';
       else this.beginBusGetIn(p,car,boarding);
      }).catch(fail);
      if(!this.busEntryClips)fail('No bus entry animation provider');
      return {x:0,z:0};
     }
     bus.route=this.carDoorRoute(car,q,door,bus.route);
     return this.roundCarsFrom(q,bus.route?.points[bus.route.at]??door,cars,car);
    }
    private beginBusGetIn(p:Pedestrian,car:WorldCar,boarding:BusBoarding){
     const door=DOOR.rightFront;
     if(car.speed2D()>.1){this.fallFromBusDoor(p,car,boarding);return;}
     if(!car.doorFullyOpen(door)){
      if(car.locked){boarding.phase=boarding.clips?.locked?'locked':'stand';boarding.time=0;return;}
      if(!(car.animGroup.special&VEHICLE_ANIM_SPECIAL.noOpenDoor)&&boarding.clips?.open){
       boarding.phase='open';boarding.time=0;return;
      }
      car.openDoor(door,1);
     }
     boarding.phase='getIn';boarding.time=0;
    }
    private fallFromBusDoor(p:Pedestrian,car:WorldCar,boarding:BusBoarding){
     const point=this.busPassengerDoor?.(car);
     if(point)this.placeOnGround(p,point.x,point.z,point.y);
     if(this.busDoorUsers.get(car)===p)this.busDoorUsers.delete(car);
     if(!car.doorMissing(DOOR.rightFront))car.setDoorOpen(DOOR.rightFront);
     boarding.phase='falling';
     this.scriptFall(p,'ko_spin_r',2000);
    }
    private stepAttractor(p:Pedestrian,dt:number){
     const a=p.attract!;a.time+=dt;
     // UseAttractor requests a leisure abort only for a broken object, not an unloaded placement.
     if(this.attractorQueues.get(a.key)?.effect.objectOwner?.broken){
      if(a.type===PED_ATTRACTOR.seat||a.type===PED_ATTRACTOR.step){
       // SitDownThenIdleThenStandUp keeps its sequence but zeroes the idle duration.
       a.idleSeconds=0;
       if(a.phase==='idle'){this.standUpFromSeat(p);return;}
      }
      // WaitForDryWeather forwards the abort to StandStill, then renews it if it is still raining.
      if(a.phase==='stand'&&(a.type===PED_ATTRACTOR.pizza||a.type===PED_ATTRACTOR.lookAt||a.type===PED_ATTRACTOR.shelter))a.until=a.time;
     }
    if(a.phase==='idle'&&this.frameDue&&!p.look)this.trySeatLook(p,Math.random);
    if(a.time<a.until)return;
    switch(a.phase){
     case 'presit':{
      if(a.instantSit){this.idleInSeat(p);return;}
      const clips=this.sitClips(a.type);a.phase='sit';a.time=0;a.until=p.view.reactionDuration(clips.down)??1;if(p.view.hasReaction(clips.down))p.view.playReaction(clips.down);return;
     }
     case 'sit':{
      if(a.leaving){this.standUpFromSeat(p);return;}
      this.idleInSeat(p);
      return;
     }
     case 'idle':this.standUpFromSeat(p);return;
     case 'use':p.money+=20+20*Math.floor(Math.random()*50);this.leaveAttractor(p);return;
     case 'stand':if(a.type===PED_ATTRACTOR.shelter&&(this.rain?.()??0)>=.2){a.time=0;a.until=1;return;}
      // A pizza counter takes 10 from the customer when he is done (CTaskComplexUseAttractor::CreateNextSubTask).
      if(a.type===PED_ATTRACTOR.pizza)p.money=Math.max(0,p.money-10);
      this.leaveAttractor(p);return;
     default:this.leaveAttractor(p);
    }
   }
   private idleInSeat(p:Pedestrian){
    const a=p.attract!,idle=a.idleSeconds??DEFAULT_SEATED_TASK_SECONDS,clips=this.sitClips(a.type);
    a.phase='idle';a.time=0;a.until=idle;
    if(p.view.hasReaction(clips.idle))p.view.playReaction(clips.idle,idle,false,0,true,.9+Math.random()*.6);
   }
   /** CTaskSimpleSitIdle (0x637A60): try the closest scanned ped, otherwise look at a point ahead. */
   private trySeatLook(p:Pedestrian,random:()=>number){
    if(random()>=.05)return;
    const duration=lookAtDurationMs(random),{position,heading}=p.actor.player;
    const fx=Math.sin(heading),fz=Math.cos(heading);
    const closest=p.pedScanner?.entities[0];
    const target=closest==='player'?this.sim.player.position:closest?.actor.player.position;
    p.lookTarget=undefined;p.lookAt=undefined;p.lookAtAttractor=true;
    const task=p.look=startLookAt(this.clock*1000,duration,750);
    if(target&&random()<.25&&(target.x-position.x)*fx+(target.z-position.z)*fz>.2){
     if(closest!=='player')p.lookTarget=closest;
     p.trackedLook={task,position:()=>{
      if(closest==='player'){
       const q=this.sim.player.position;
       return this.playerView()?.headPosition()??{...q,y:q.y+.9};
      }
      if(!closest||!this.people.includes(closest))return;
      const q=closest.actor.player.position;
      return closest.view.headPosition()??{...q,y:q.y+.9};
     }};
    }else{
     const forward=1+random()*4,right=-4+random()*8;
     p.lookAt={x:position.x+fx*forward-fz*right,y:position.y+PED_ORIGIN_HEIGHT,z:position.z+fz*forward+fx*right};
    }
   }
   /** CTaskSimpleStandUp: SEAT_up or Stepsit_out, after which the sit task ends. */
   private standUpFromSeat(p:Pedestrian){
    const a=p.attract!,clips=this.sitClips(a.type);
    if(a.phase==='idle'&&p.look){
     p.look.endTime=Math.min(p.look.endTime,this.clock*1000+750);
     p.look.targetBlend=0;p.look.targetTime=p.look.endTime;p.look.blendingOut=true;
    }
    a.phase='up';a.time=0;a.until=p.view.reactionDuration(clips.up)??1;if(p.view.hasReaction(clips.up))p.view.playReaction(clips.up);
   }
   /** CPedAttractorManager::BroadcastDeparture: the slot frees, the peds behind walk up a slot (2 s a slot) and the
    * ped wanders on. */
   private leaveAttractor(p:Pedestrian){
    if(!p.attract)return;
    this.departAttractor(p);p.attract=undefined;
    if(p.view.reactionName&&/^(atm|seat_down|seat_idle|seat_up|stepsit_in|stepsit_loop|stepsit_out)$/.test(p.view.reactionName))p.view.clearReaction();
    this.chooseTarget(p);
   }
   private departAttractor(p:Pedestrian){
    const a=p.attract!,bus=a.bus?.car;
    if(bus&&this.busDoorUsers.get(bus)===p)this.busDoorUsers.delete(bus);
    const queue=this.attractorQueues.get(a.key);if(!queue)return;
    this.moveAttractorQueue(queue,queue.depart(p.id,a.type===PED_ATTRACTOR.shelter?this.shelteredAt(a.key):undefined));
    if(!queue.peds.length)this.attractorQueues.delete(a.key);
   }
   private shelteredAt(key:string){
    const sheltered=new Set(this.people.filter(p=>p.attract?.key===key&&p.attract.phase==='stand').map(p=>p.id));
    return (id:number)=>sheltered.has(id);
   }
   private moveAttractorQueue(queue:AttractorQueue,moves:ReturnType<AttractorQueue['depart']>){
    for(const move of moves){
     const q=this.people.find(o=>o.id===move.ped);if(q?.attract?.key!==queue.effect.key)continue;
     const pos=queue.slotPosition(move.slot);
     q.attract.phase='go';q.attract.goal={x:pos[0],z:-pos[1]};q.attract.heading=queue.slotHeading(move.slot);
     q.attract.slot=move.slot;q.attract.startAt=move.delaySeconds;q.attract.time=0;q.attract.until=Infinity;
     q.attract.slideTime=undefined;
    }
   }
   /** CPopCycle::Update's ped targets for the player's zone (fleet provider); without them the turf rolls decide. */
   pedTargets?:()=>(PopulationTargets&{gangStrengths?:readonly number[];noCops?:boolean})|undefined;
   /** CPopulation::m_bDontCreateRandomCops (SET_CREATE_RANDOM_COPS off), which FindNewPedType reads. */
   dontCreateRandomCops?:()=>boolean;
   /** The city's cop model for CPopulation::ChoosePolicePedOccupation (COP_TYPE_CITYCOP by the zone's level). */
   copModel?:()=>string|undefined;
   /** CPopulation::ManagePed keeps every ped while the active camera is in MODE_SNIPER, MODE_SNIPER_RUNABOUT or
    * MODE_CAMERA, or looking left, right or behind. */
   cameraKeepsPeds?:()=>boolean;
   /** Bit mask of the gangs with INITIAL strength in the zone at a point (fleet/zone provider). */
   gangsNeeded?:(x:number,z:number)=>number;
   streamGangCars?:(needed:number)=>void;
   private gangRoster?:GangPedRoster;
   /** The gang models CStreaming keeps resident (two of each active gang), for drive-by crews. */
   gangResident(gang:number){return this.gangRoster?.resident(gang)??[];}
   private specificDrivers=new SpecificDrivers(Math.random,model=>this.catalog?.characterRequested(model)??false);
   prepareSpecificDrivers(modelName:string|undefined,level:number){
    const catalog=this.catalog;if(!catalog)return;
    for(const name of this.specificDrivers.modelsToRequest(modelName,level))this.requestSpecificDriver(catalog,name);
   }
   private requestSpecificDriver(catalog:Catalog,name:string){
    if(catalog.hasModel(name)&&!catalog.characterRequested(name))void catalog.character(name).catch(error=>{
     if(!this.disposed)this.error=`Fixed driver ${name}: ${String(error)}`;
    });
   }
   /** AddPedInCar only takes the fixed driver if its model has finished loading. */
   specificDriver(modelName:string|undefined,level:number){
    const catalog=this.catalog;if(!catalog)return undefined;
    const name=this.specificDrivers.forCar(modelName,level);
    if(name&&catalog.loadedCharacter(name))return name;
    if(name)this.requestSpecificDriver(catalog,name);
    return undefined;
   }
   /** AddPedInCar falls back to MALE01 if the selected gang model has no render object yet. */
   gangDriver(gang:number){
    const catalog=this.catalog;
    if(!catalog)return undefined;
    const model=this.gangRoster?.choose(gang);
    if(model){
     if(catalog.loadedCharacter(model))return model;
     this.requestGangCharacter(catalog,model);
    }
    return catalog.hasModel('male01')?'male01':undefined;
   }
   private requestGangCharacter(catalog:NonNullable<WorldPedestrians['catalog']>,model:string){
    if(catalog.hasModel(model)&&!catalog.loadedCharacter(model))void catalog.character(model).catch(error=>{
     if(!this.disposed)this.error=`Gang model ${model}: ${String(error)}`;
    });
   }
   private chooseCivilian(skip?:(name:string)=>boolean,checkRace=!populationThemeActive()){
    let references:Map<string,number>|undefined;
    return this.roster?.choose(name=>(references??=this.populationModelReferences()).get(name.toLowerCase())??0,skip,checkRace);
   }
   trainCivilian(){
    return this.rosterCivilian();
   }
   /** CPopulation::ChooseCivilianOccupationForVehicle: prefer models not already seated, then reference tier and slot. */
   rosterDriver(vehicleClass:string|undefined,modelsInside?:ReadonlySet<string>){
    const catalog=this.catalog,roster=this.roster;if(!catalog||!roster)return undefined;
    const references=this.populationModelReferences(),themed=populationThemeActive();
    let best:string|undefined,repeat:string|undefined,fewest=4,fewestRepeat=4;
    for(const name of roster.loaded){
     const key=name.toLowerCase(),count=references.get(key)??0;
     if(count>=4||!themed&&(!roster.acceptable(name)||!catalog.canDrive(name,vehicleClass)))continue;
     if(modelsInside?.has(key)){
      if(count<fewestRepeat){repeat=name;fewestRepeat=count;}
     }else if(count<fewest){best=name;fewest=count;}
    }
    return best??repeat??(catalog.hasModel('male01')?'male01':undefined);
   }
   /** Officers the street spawner may add: the native pursuit cap (CWanted::m_MaxCopsInPursuit) less cops already committed elsewhere. */
   footOfficerLimit:()=>number=()=>this.law?.native.maxCopsInPursuit??0;
  /** The dead-ped decision draw (CDecision::MakeDecision's random), overridable by probes. */
  deadPedRandom:()=>number=()=>this.damageRandom.next()/32768;
  /** CGangWars::ClearTheStreets changes the current civilian wander tasks once. */
  clearTheStreets(){
   for(const p of this.people){
    if(!/^CIV(MALE|FEMALE)$/i.test(pedTypeName(p)??'')||p.order||p.loiter||
     !this.calmWanderer(p)||p.admiredVehicle||p.gunAimPose||p.view.inVehiclePose||!(p.target||p.interiorWander))continue;
    p.evacuating=true;
   }
  }
  /** CGangWars::DontCreateCivilians: no civilian spawns while a war runs. */
  noCivilians:()=>boolean=()=>false;
  /** CPopulation::Update still manages existing peds during cutscene processing, but does not generate more. */
  ambientCreationBlocked?:()=>boolean;
  populationStreamingBlocked?:()=>boolean;
  pendingVehicleModels?:()=>number;
  canStreamPopulationModels(creationBlocked=this.ambientCreationBlocked?.()){
   return !creationBlocked&&this.populationOutside?.()!==false&&!this.populationStreamingBlocked?.();
  }
  populationStreamingBusy(){
   return (this.catalog?.pendingCharacterModels?.()??0)+(this.pendingVehicleModels?.()??0)>5;
  }
  gangResidencyBlocked?:()=>boolean;
  private populationAllows(type:'civilian'|'cop'|'dealer'|'gang'){
   const targets=this.pedTargets?.();
   if(this.disposed||this.ambientCreationBlocked?.()||this.pedTargets&&!targets)return false;
   const cap=this.limits?.()??{civilians:18,total:26};
   if(this.people.length>=cap.total)return false;
   if(type==='cop')return !this.dontCreateRandomCops?.()&&!this.gangWarFighting?.()&&!this.noPoliceZone?.()&&!targets?.noCops;
   if(this.people.filter(p=>!p.officer&&!p.mission).length>=cap.civilians)return false;
   if(type==='gang')return !this.dontCreateRandomGangMembers?.();
   return type!=='civilian'||!this.noCivilians();
  }
  /** CPopulation::AddPed's gang weapon draws (RandomBool(33) and CGangInfo::GetRandomWeapon), overridable by probes. */
  gangWeaponRandom:()=>number=Math.random;
  /** CTaskComplexGangLeader's draws (talk anims, looks, the 5 % walk), overridable by probes. */
  hangoutRandom:()=>number=Math.random;
  gangScanRandom:()=>number=Math.random;
  /** The R16 draws of CTaskComplexGangFollower::CreateNextSubTask (the turn to face a member). */
  followRandom:()=>number=Math.random;
  private gangWanderSeconds(){return (15000+Math.floor(this.hangoutRandom()*15000))/1000;}
  private startGangHangout(leader:Pedestrian,size:number){
   leader.hangout=this.hangoutRandom()<.05||size<3?{phase:'wander',time:this.gangWanderSeconds(),joinAfter:this.clock+5}:{phase:'stand',time:5};
  }
  /** GangLeader::ScanForStuff uses one roll for both cached entity scans. */
  private scanGangLeader(leader:Pedestrian){
   const party=leader.party,task=leader.hangout;
   if(!party||!task||this.clock<(task.scanAt??0))return;
   const roll=Math.floor(this.gangScanRandom()*100);
   if(roll<5){this.scanGangLean(leader,task);return;}
   if(roll!==20)return;
   // The retail branch checks the leader's current gang-wander timer.
   if(task.phase==='wander'&&this.clock<(task.joinAfter??0))return;
   const type=nativePedType(pedTypeName(leader));
   if(type===undefined)return;
   for(const candidate of leader.pedScanner?.entities??[]){
    if(!candidate||candidate==='player'||candidate===leader||candidate.health<=0||candidate.mission||playerGroupMember(this,candidate)||
     nativePedType(pedTypeName(candidate))!==type||candidate.party===party)continue;
    if(!candidate.party&&this.scriptGroupFollowers?.(candidate)===undefined&&party.members.length<8){
     this.addPartyFollower(party,candidate);candidate.loiter=false;
     this.usePartyDecisionMaker(candidate);
     if(this.catalog)candidate.view.installReactions(this.catalog.gangClips,true);
    }
    // The native scan also attempts a partner task here, even when membership did not change.
    task.scanAt=this.clock+10;
    return;
   }
  }
  private readonly gangLeaningCars=new WeakMap<WorldCar,Pedestrian>();
  private gangLeanTarget(p:Pedestrian,car:WorldCar){
   const foot=p.actor.player.position,origin=car.car.body.translation();
   const right=car.worldPoint({x:1,y:0,z:0}).sub(origin);
   const side=right.dot({x:foot.x-origin.x,y:foot.y+PED_ORIGIN_HEIGHT-origin.y,z:foot.z-origin.z})>0?1:-1;
   const bounds=car.assets.collision.bounds;
   return {right:right.multiplyScalar(side),point:car.worldPoint({x:(side>0?bounds.max[0]:bounds.min[0])+side*.5,y:0,z:0})};
  }
  private scanGangLean(p:Pedestrian,task:NonNullable<Pedestrian['hangout']>){
   const at=p.actor.player.position;
   let chosen:{car:WorldCar;duration:number}|undefined;
   for(const car of p.vehicleScanner?.entities??[]){
    if(!(car instanceof WorldCar)||car.assets.vehicle.type!=='car'||car.disposed||car.wrecked||
     !car.abandoned||car.controlled||car.missionCar||this.gangLeaningCars.has(car))continue;
    const q=car.car.body.translation(),dy=at.y+PED_ORIGIN_HEIGHT-q.y;
    if(Math.abs(dy)>=5||(at.x-q.x)**2+dy**2+(at.z-q.z)**2>=300)continue;
    // Retail queues each match; the later event replaces the earlier event of equal priority.
    chosen={car,duration:(10000+Math.floor(this.gangScanRandom()*15000))/1000};
   }
   if(!chosen)return;
   task.scanAt=this.clock+60;
   const {car,duration}=chosen,target=this.gangLeanTarget(p,car).point;
   if(target.distanceToSquared({x:at.x,y:at.y+PED_ORIGIN_HEIGHT,z:at.z})<1||
    !p.view.hasReaction('leanin')||!p.view.hasReaction('leanidle')||!p.view.hasReaction('leanout'))return;
   this.gangLeaningCars.set(car,p);
   p.gangLean={car,target,phase:'approach',duration};
  }
  private stopGangLean(p:Pedestrian){
   const task=p.gangLean;if(!task)return;
   if(this.gangLeaningCars.get(task.car)===p)this.gangLeaningCars.delete(task.car);
   if(p.view.reactionName==='leanin'||p.view.reactionName==='leanidle'||p.view.reactionName==='leanout')p.view.clearReaction();
   p.gangLean=undefined;
  }
  private stepGangLean(p:Pedestrian,facePoint:(x:number,z:number)=>number){
   const task=p.gangLean!;
   const {car,target}=task,at=p.actor.player.position;
   if(car.disposed){this.stopGangLean(p);return;}
   const {right,point}=this.gangLeanTarget(p,car),body=car.car.body,origin=body.translation();
   const offset=new Vector3(at.x-origin.x,at.y+PED_ORIGIN_HEIGHT-origin.y,at.z-origin.z);
   const velocity=new Vector3().crossVectors(body.angvel(),offset).add(body.linvel());
   if(car.occupied||WorldCar.hasDriverPed?.(car)||!car.abandoned||velocity.lengthSq()>.5**2||point.distanceToSquared(target)>.1**2){
    if(task.phase==='approach'||task.phase==='face'){this.stopGangLean(p);return;}
    task.leave=true;
   }
   if(task.phase==='approach'){
    const dx=target.x-at.x,dz=target.z-at.z;
    if(dx*dx+dz*dz>.05**2)return {dx,dz,speed:p.walkSpeed};
    task.phase='face';
   }
   if(task.phase==='face'){
    if(facePoint(at.x+right.x,at.z+right.z)<=.05&&this.clock>=(task.until??0)){
     if(this.gangAnimsAllowed()){task.phase='in';p.view.playReaction('leanin');}
     else task.until=this.clock+.5;
    }
   }else if(task.phase==='in'&&p.view.reactionPlayedOut){
    if(task.leave){task.phase='out';p.view.playReaction('leanout');}
    else{task.phase='idle';task.until=this.clock+task.duration;p.view.playReaction('leanidle',Infinity,false,0,true);}
   }else if(task.phase==='idle'&&(task.leave||this.clock>=task.until!)){
    task.phase='out';p.view.playReaction('leanout');
   }else if(task.phase==='out'){
    if(p.view.reactionPlayedOut){this.stopGangLean(p);return;}
    if(task.leave)p.view.setReactionSpeed('leanout',3);
   }
   return {dx:0,dz:0,speed:0};
  }
  private usePartyDecisionMaker(p:Pedestrian){
   if(p.decisionMaker!==0){p.decisionMakerInGroup=p.decisionMaker;p.decisionMaker=0;}
  }
  /** The group's decision draw when a hating gang member sights the player (RANDOM.grp's kill-threats share). */
  turfRandom:()=>number=Math.random;
  /** The jacked driver's decision draw and CreateStealCarBackSeq's coin, overridable by probes. */
  jackedRandom:()=>number=()=>this.damageRandom.next()/32768;
  /** The player's vehicle for the cop wander's LookForCarAlarms and LookForStolenCopCars: where it is, whether its
   * alarm sounds (m_nAlarmState counting down), whether it is a law enforcer and whether it is wrecked. */
  playerVehicle?:()=>{position:{x:number;y:number;z:number};alarm:boolean;law:boolean;wrecked:boolean}|undefined;
  /** The same CEventGunShot for the peds in vehicles (the traffic drivers): the shot's point, whether it was silenced,
   * and whether the player fired it. */
  onGunShot?:(shot:HeardGunshot)=>void;
  /** Bikes participate in both the approach warning and the contact pass. */
  bikes?:()=>Iterable<PedBike>;
 /** SurfaceInfos_c::IsShootThrough for a bullet line's face (the host's surface table). */
 isShootThrough?:(hit:RAPIER.RayColliderIntersection)=>boolean;
  /** The train carriages, which strike peds as the train branch of ProcessCollisionSectorList does. */
  trains?:()=>Iterable<PedStriker>;
  /** The body of the bike, boat or aircraft the player rides (his own collider is off while he does), and whether it
   * is a bike, whose rider a bullet can strike. */
  playerRide?:()=>{body:RAPIER.RigidBody;bike:boolean}|undefined;
   /** Popcycle density caps for the current zone and clock (fleet provider; 18/26 fallback). */
   limits?:()=>{civilians:number;total:number}|undefined;
   seatedPopulation?:(assignedOnly?:boolean)=>Iterable<{pedType?:string;gang?:number;modelRef?:number|string}>;
   seatedPolicePopulation?:()=>number;
   private pendingVehiclePeds?:Set<{pedType?:string;gang?:number;modelRef?:number|string}>;
   holdVehiclePedInCensus(ped:{pedType?:string;gang?:number;modelRef?:number|string}){
    const pending=this.pendingVehiclePeds??=new Set();
    pending.add(ped);
    return ()=>pending.delete(ped);
   }
   private *populationModelsInUse(){
    for(const group of [this.people,this.seatedPopulation?.(true)??[],this.pendingVehiclePeds??[]]){
     for(const {modelRef} of group){
      const model=modelRef===undefined?undefined:this.modelNameForRef(modelRef)?.toLowerCase();
      if(model!==undefined)yield model;
     }
    }
   }
   hasPopulationModelReference(model:string){
    const key=model.toLowerCase();
    for(const used of this.populationModelsInUse())if(used===key)return true;
    return false;
   }
   private populationModelReferences(){
    const models=new Map<string,number>();
    for(const model of this.populationModelsInUse())models.set(model,(models.get(model)??0)+1);
    return models;
   }
   private populationCounts(){
    const counted={civilians:0,cops:this.seatedPolicePopulation?.()??0,dealers:0,gangs:0},byGang=Array(10).fill(0);
    const add=(p:Acquainted&{officer?:boolean;gang?:number;dealer?:boolean})=>{
     const {pedType,officer,gang}=pedTypeInfo(p);
     if(officer)counted.cops++;
     else if(pedType==='DEALER'||pedType===undefined&&p.dealer)counted.dealers++;
     else if(gang!==undefined){counted.gangs++;byGang[gang]++;}
     else if(pedType===undefined||pedType==='CIVMALE'||pedType==='CIVFEMALE'||pedType==='CRIMINAL'||pedType==='PROSTITUTE')counted.civilians++;
    };
    for(const p of this.people)add(p);
    for(const p of this.seatedPopulation?.()??[])add(p);
    for(const p of this.pendingVehiclePeds??[])add(p);
    return {counted,byGang};
   }
   /** CLoadMonitor::m_bEnableAmbientCrime controls NPC criminal tasks independently of player pursuit. */
   ambientCrimeEnabled?:()=>boolean;
   /** Gang turf at a native point: pedgrp.dat gang index 0–9 with INITIAL strength 0–255. */
   gangTurf?:(x:number,z:number)=>{gang:number;strength:number}|undefined;
   /** CPopulation::m_bDontCreateRandomGangMembers, which a script sets with SET_CREATE_RANDOM_GANG_MEMBERS. */
   dontCreateRandomGangMembers?:()=>boolean;
   /** CPopulation::m_bOnlyCreateRandomGangMembers, which SET_ONLY_CREATE_GANG_MEMBERS sets. */
   onlyCreateRandomGangMembers?:()=>boolean;
   /** Dealer corner strength (INITIAL SET_ZONE_DEALER_STRENGTH 0–255). */
   dealerTurf?:(x:number,z:number)=>number|undefined;
   dealerSlot?:()=>number|undefined;
   populationOutside?:()=>boolean;
   private dealerRetryAt=new Map<string,number>();
   private requestAmbientDealer(){
    const index=this.dealerSlot?this.dealerSlot():0;
    const catalog=this.catalog;
    const model=index===undefined?undefined:catalog?.dealers?.[index];
    if(!model||!catalog?.hasModel(model)||catalog.characterRequested(model)||
     this.clock<(this.dealerRetryAt.get(model)??-Infinity))return;
    this.dealerRetryAt.delete(model);
    return catalog.character(model).catch(error=>{
     if(!this.disposed){
      this.dealerRetryAt.set(model,this.clock+1.5);
      this.error=`Dealer model ${model}: ${String(error)}`;
     }
    });
   }
   private ambientDealerModel(){
    const catalog=this.catalog;
    if(!catalog?.dealers||this.populationOutside?.()===false)return;
    for(let i=catalog.dealers.length-1;i>=0;i--){
     const model=catalog.dealers[i],built=catalog.loadedCharacter(model);
     if(built)return {model,built};
    }
   }
  private populationSpawnInBand(point:{x:number;y:number;z:number},reinforcement:boolean){
   const center=this.populationCenter(),d=Math.hypot(point.x-center.x,point.z-center.z),hidden=this.canSpawn(point,2),pcdm=this.pcdm();
   if(reinforcement)return hidden&&d>=35&&d<onscreenSpawnBand(pcdm).max;
   const band=this.initialPopulationPass?initialSpawnBand(pcdm):hidden?offscreenSpawnBand(pcdm):onscreenSpawnBand(pcdm);
   return d>=band.min&&d<=band.max&&point.y>center.y-25;
  }
  private attractorSpawnInBand(point:{x:number;y:number;z:number}){
   const center=this.populationCenter(),pcdm=this.pcdm();
   const hidden=this.canSpawn(point,2);
   const band=this.initialPopulationPass?initialSpawnBand(pcdm):hidden?offscreenSpawnBand(pcdm):onscreenSpawnBand(pcdm);
   const distance=Math.hypot(point.x-center.x,point.y-center.y,point.z-center.z);
   return distance>=band.min&&distance<=band.max;
  }
  /** Validate the support and standing space of a pedestrian spawn position. */
  private populationSpawnPosition(x:number,z:number,top:number,depth=6){
   const world=this.sim.world;
   const fixed=RAPIER.QueryFilterFlags.ONLY_FIXED|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS;
   const hit=world.castRayAndGetNormal(new RAPIER.Ray({x,y:top,z},{x:0,y:-1,z:0}),depth,true,fixed);
   // An offset spawn probe can start inside a building. Rapier reports a hit at the ray's origin in that case.
   if(!hit||hit.timeOfImpact<=0||hit.normal.y<.5)return;
   // Let the capsule's lower sphere rest on a slope without intersecting the support plane.
   const rise=PED_STAND_PROBE.radius*(1/hit.normal.y-1);
   const position={x,y:top-hit.timeOfImpact+.03+rise,z};
   const center={...position,y:position.y+PED_STAND_PROBE.halfHeight+PED_STAND_PROBE.radius};
   // Only static surfaces can support a spawn. A car or another pedestrian can still occupy it.
   if(!world.intersectionWithShape(center,NO_ROTATION,PED_STAND_PROBE,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS))return position;
  }
  /** A corner dealer (pedgrp.dat dealers): loiters on the spot until spooked. */
  private spawnDealer(node:PathNode,center:{x:number;z:number},{model,built}:NonNullable<ReturnType<WorldPedestrians['ambientDealerModel']>>){
   const x=node.position[0],z=-node.position[1];
   if(Math.hypot(x-center.x,z-center.z)>65)return false;
   if(!this.populationSpawnInBand({x,y:node.position[2]+1,z},false))return false;
   if(!this.populationAllows('dealer'))return false;
   const position=this.populationSpawnPosition(x,z,node.position[2]+3);
   if(!position||!this.populationSpawnInBand({x,y:position.y+1,z},false))return false;
   const p=this.createPed({position,heading:Math.random()*Math.PI*2,source:built.source,officer:false,node,weapon:undefined,speed:0,speeds:built.speeds,stats:built.stats,modelRef:model,loiter:true,dealer:true});
   p.target=node;p.previousNode=undefined;
   return true;
  }
  /** A turf gang party (CPopulation::AddToPopulation + PlaceGangMembers):
   * native party size with formation offsets around the leader's node. */
  private async spawnGangParty(gang:number,size:number,node:PathNode,center:{x:number;z:number}){
   const catalog=this.catalog!;
   const members=catalog.gangs[gang]??[];
   if(!members.length)return false;
   // CPopulation::AddPed: a third of the gang members draw one of the gang's weapons (CGangs, script-set); a melee
   // choice the ped catalog cannot arm (the Families' knife) leaves the member unarmed.
   let leader:Pedestrian|undefined;const party:Pedestrian[]=[];
   for(let i=0;i<size;i++){
    if(!this.populationAllows('gang'))break;
    const model=this.gangRoster?.choose(gang);if(!model)break;
    const offset=i===0?{x:0,z:0}:gangFormationOffset(i);
    const x=node.position[0]+offset.x,z=-node.position[1]+offset.z;
    if(Math.hypot(x-center.x,z-center.z)>65)continue;
    if(!this.populationSpawnInBand({x,y:node.position[2]+1,z},false))continue;
    if(!this.populationSpawnPosition(x,z,node.position[2]+3))continue;
    let built:{source:import('../render/NativeCharacter').CharacterSource;speeds:{walk:number;run:number;sprint:number};stats:{attack:number;defend:number}};
    try{built={source:await catalog.character(model),speeds:await catalog.characterSpeeds(model),stats:await catalog.characterStats(model)};}
    catch(error){if(!this.disposed)this.error=`Gang pedestrian ${model}: ${String(error)}`;break;}
   let armed:Awaited<Catalog['weapon']>|undefined;
   // CPopulation::AddPed: under CHEAT_NINJA_THEME a GANG7 member takes the katana; any other gang member a third of the
   // time one of its gang's weapons.
   const id=CHEATS.isActive('ninja')&&gangPedType(gang)===PED_TYPE_GANG7?WEAPON.katana:gangMemberArmed(this.gangWeaponRandom)?randomGangWeapon(gang,this.gangWeaponRandom):undefined;
   if(id){try{armed=await catalog.armedWith(id);}catch{armed=undefined;}}
   if(!this.populationAllows('gang'))break;
   const focus=this.populationCenter();
   if(this.gangsNeeded&&!(this.gangsNeeded(focus.x,focus.z)&(1<<gang)))break;
   if(!this.gangRoster?.resident(gang).includes(model))continue;
   const position=this.populationSpawnPosition(x,z,node.position[2]+3);
   if(!position||!this.populationSpawnInBand({x,y:position.y+1,z},false))continue;
   const p=this.createPed({position,heading:this.sim.player.heading,source:built.source,officer:false,node,weapon:armed,speed:built.speeds.walk,speeds:built.speeds,stats:built.stats,gang,modelRef:model});
    if(leader){p.target=leader.target;p.previousNode=leader.previousNode;}
    else{this.chooseTarget(p);leader=p;}
    this.faceWanderTarget(p);
    party.push(p);p.view.installReactions(catalog.gangClips,true);
   }
   // CTaskComplexGangLeader::CreateFirstSubTask: a walk (5 %, or fewer than three members) or a 5 s stand.
   // CPedGroupMembership::AddMember (0x5F6AE0): members of a CPedGroup wear decision maker 0 (GangMbr.ped), saving
   // their pedstat decision maker (R_Tough.ped = 3) in m_nDecisionMakerTypeInGroup until they leave the group.
   const formed=party.filter(m=>!m.follow&&this.people.includes(m));leader=formed.includes(leader!)?leader:formed[0];
   if(leader){
    const group={leader,members:[leader]};
    leader.party=group;
    for(const m of formed){
     if(m!==leader)this.addPartyFollower(group,m);
     this.usePartyDecisionMaker(m);
    }
    this.startGangHangout(leader,formed.length);
   }
   return party.length>0;
  }
  private faceWanderTarget(p:Pedestrian){
   if(!p.target)return;
   const to=this.wanderPoint(p),q=p.actor.player.position,dx=to.x-q.x,dz=to.z-q.z;
   if(dx*dx+dz*dz>1e-4)p.actor.player.heading=Math.atan2(dx,dz);
  }
  private hideMuzzleFlash(gun:ReturnType<typeof modelObject>|undefined){
   if(!gun)return;
   for(const binding of gun.materialBindings)if(binding.source.texture.toLowerCase().startsWith('muzzle'))binding.material.visible=false;
  }
  private installWeaponClips(view:NativeCharacter,armed:NonNullable<Pedestrian['weapon']>){
   if(armed.clip)view.installReactions({police_fire:armed.clip},true);
   if(armed.crouchClip)view.installReactions({police_crouch_fire:armed.crouchClip},true);
   if(armed.reloadClip)view.installReactions({police_reload:armed.reloadClip},true);
   if(armed.crouchReloadClip)view.installReactions({police_crouch_reload:armed.crouchReloadClip},true);
   if(armed.melee){
    const {attacks,ground}=armed.melee;
    view.installReactions(Object.fromEntries(attacks.map((clip,i)=>[`wpn_melee_${i+1}`,clip])));
    if(ground)view.installReactions({wpn_melee_g:ground});
   }
  }
  private createPed(o:{position:{x:number;y:number;z:number};heading:number;source:import('../render/NativeCharacter').CharacterSource;officer:boolean;node?:PathNode;weapon?:Awaited<Catalog['weapon']>;flee?:number;speed?:number;speeds?:{walk:number;run:number;sprint:number};stats?:{attack:number;defend:number;temper?:number;decisionMaker?:number;flags?:number;headingChange?:number;pedType?:string;rich?:boolean};gang?:number;modelRef:number|string;loiter?:boolean;dealer?:boolean;gunAccuracy?:number}){
  const catalog=this.catalog!,body=this.sim.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(o.position.x,o.position.y+.9,o.position.z));this.bodyHandles.add(body.handle);
  const collider=this.sim.world.createCollider(RAPIER.ColliderDesc.capsule(.6,.3).setSolverGroups(PED_SOLVER_GROUPS),body),controller=this.sim.world.createCharacterController(.025);
  controller.enableAutostep(.3,.2,false);controller.enableSnapToGround(.25);
  const view=new NativeCharacter(o.source);view.installReactions(this.reactions(catalog));view.startFirstCycleAt(Math.random());this.scene.add(view.root);
  // CCopPed::CCopPed (CopPed.cpp:69-103): SWAT (Micro-Uzi), FBI (MP5) and Army (M4) carry no nightstick and start
  // with their gun active; city cops carry nightstick + delayed pistol and start on slot 0 (unarmed).
  const hasNightstick=o.officer&&!/^(swat|fbi|army)$/i.test(String(o.modelRef));
  const initialCopWeapon:CopWeapon=o.officer?(hasNightstick?'unarmed':'pistol'):'unarmed';
  let gun:ReturnType<typeof modelObject>|undefined;
  if(o.weapon?.asset){
   const asset=o.weapon.asset;gun=modelObject(asset.model,asset.textures);gun.root.rotation.set(0,0,0);
   gun.root.traverse(obj=>{const i=obj.userData.nativeFrame;if(i!==undefined&&asset.model.frames[i].parent<0)obj.matrix.identity();delete obj.userData.nativeFrame;});
   this.hideMuzzleFlash(gun);
   if(o.officer)gun.root.visible=initialCopWeapon==='pistol';
   view.hand()?.add(gun.root);
  }
  if(o.weapon)this.installWeaponClips(view,o.weapon);
  let stick:ReturnType<typeof modelObject>|undefined;const nightstick=hasNightstick?catalog.nightstick:undefined;
  if(nightstick?.asset){const asset=nightstick.asset;stick=modelObject(asset.model,asset.textures);stick.root.rotation.set(0,0,0);stick.root.traverse(obj=>{const i=obj.userData.nativeFrame;if(i!==undefined&&asset.model.frames[i].parent<0)obj.matrix.identity();delete obj.userData.nativeFrame;});stick.root.visible=false;view.hand()?.add(stick.root);}
  if(nightstick?.melee){
   const {attacks,ground}=nightstick.melee;
   view.installReactions(Object.fromEntries(attacks.map((clip,i)=>[`cop_bat_${i+1}`,clip])));
   if(ground)view.installReactions({cop_bat_g:ground});
  }
  // CPopCycle::FindNewPedType & CPopulation::AddPed override peds.ide pedType for dealers (PED_TYPE_DEALER, even for
  // BIKDRUG whose peds.ide row says CIVMALE), gang members (PED_TYPE_GANG1..10) and cops (PED_TYPE_COP).
  const resolvedPedType=o.officer?'COP':o.dealer?'DEALER':o.gang!==undefined?NATIVE_PED_TYPES[gangPedType(o.gang)]??o.stats?.pedType:o.stats?.pedType;
  const p:Pedestrian={areaCode:0,pedType:resolvedPedType,hasNightstick,attractScan:Math.random()*ATTRACTOR_SCAN_SECONDS,copScan:0,criminalsAt:0,wanderDir:Math.floor(Math.random()*8),seed:Math.floor(Math.random()*32768),scratch:0,money:pedMoneyCount(Math.random,!!o.stats?.rich),copWeapon:initialCopWeapon,stick,id:this.nextId++,weapon:o.weapon,gunState:o.weapon?{time:0,rounds:o.weapon.info.clip,reload:0,active:false}:undefined,flash:0,deadTime:0,officer:o.officer,arrest:0,gun,health:100,armour:o.officer?copArmour(String(o.modelRef)):0,actor:{player:{...this.sim.player,tilt:undefined,position:{...o.position},previous:{...o.position},heading:o.heading,health:100,stamina:100,crouched:false,grounded:true,speed:o.speed??0}},body,collider,controller,view,target:o.node,down:0,flee:o.flee??0,impulse:{x:0,z:0},blocked:0,retaliate:0,retaliateCooldown:0,meleeCooldown:0,walkSpeed:o.speeds?.walk??NATIVE_PED_WALK_SPEED,runSpeed:o.speeds?.run??NATIVE_PED_RUN_SPEED,sprintSpeed:o.speeds?.sprint??NATIVE_PED_SPRINT_SPEED,onFire:0,onFireSpeech:0,attackMult:o.stats?.attack??1,decisionMaker:o.stats?.decisionMaker??(o.officer?1:2),statFlags:o.stats?.flags??40,headingChange:o.stats?.headingChange??7.5,defendMult:o.stats?.defend??1,temper:o.stats?.temper??50,gunAccuracy:o.gunAccuracy??60,stagger:0,bumpCooldown:0,dropped:false,gait:o.speed??0,gang:o.gang,modelRef:o.modelRef,loiter:!!o.loiter,dealer:!!o.dealer,
   // CPed starts with no retention deadline; ManagePed grants one after a near or visible frame.
   neededUntil:0,alpha:0,fadeOut:false,follow:false,foe:undefined,fightStage:0};
  this.people.push(p);
  if(!p.officer)this.newStreetPeds.add(p);
  // Put a newly loaded clump at its actor before it can participate in native bullet queries. Sampling here does not
  // advance its locomotion clock or consume the street ped's randomized first cycle.
  view.update(p.actor,1);
  // CPed's constructor with CHEAT_HAVE_ABOUNTY_ON_YOUR_HEAD on: a new ped hates PLAYER1 (and is given a hate event
  // with no task, which a street decision maker has no row for).
  if(CHEATS.isActive('bounty'))this.setRelationship(p,ACQUAINTANCE_HATE,PED_TYPE_PLAYER1);
  return p;
 }
 /** The allowed path node nearest a point within `range`, by one scan. */
 private closestNode(position:{x:number;z:number},range:number){
  let best:PathNode|undefined,d2=range*range;
  for(const a of this.catalog?.areas.values()??[])for(const n of a.nodes){const dx=n.position[0]-position.x,dz=-n.position[1]-position.z,e=dx*dx+dz*dz;if(e<d2&&this.allowed(n)){d2=e;best=n;}}
  return best;
 }
 /** ThePaths.FindNodeClosestToCoors(PATH_TYPE_PED) over the loaded areas: the nearest pedestrian node's browser position. */
 nearestPedNode(position:{x:number;y:number;z:number}){
  let best:{x:number;y:number;z:number}|undefined,d2=Infinity;
  for(const a of this.catalog?.areas.values()??[])for(const n of a.nodes){
   if(n.kind!=='pedestrian')continue;const x=n.position[0],y=n.position[2],z=-n.position[1],e=(x-position.x)**2+(y-position.y)**2+(z-position.z)**2;
   if(e<d2){d2=e;best={x,y,z};}
  }
  return best;
 }
 /** RemoveFallenPeds' teleport: two units over the nearest pedestrian node (-95 where there is none), not moving. */
 private recoverFallen(p:Pedestrian){
  const state=p.actor.player,q=state.position,node=this.nearestPedNode(q);
  const to=node?{x:node.x,y:node.y+2,z:node.z}:{x:q.x,y:-95,z:q.z};
  state.position={...to};state.previous={...to};state.speed=0;p.air=undefined;p.impulse={x:0,z:0};
  p.body.setTranslation({x:to.x,y:to.y+(p.down>0?.3:.9),z:to.z},true);
 }
 /** The allowed path node nearest a point, however far: one scan rather than a sort of every node. */
 private nearestNode(position:{x:number;z:number}){return this.closestNode(position,Number.POSITIVE_INFINITY);}
  /** Fill the frame's scratch list after any player sample. The effect
   * consumes positions synchronously and keys stride state by ped. */
  walkers(out:WadeWalker[],start=0){
   let count=start;
   for(const ped of this.people){
    if(!(ped.health>0&&ped.down===0))continue;
    const {position,speed}=ped.actor.player;
    const row=out[count];
    if(row){row.key=ped;row.position=position;row.speed=speed;}
    else out[count]={key:ped,position,speed,grounded:true};
    count++;
   }
   out.length=count;
   return out;
  }
  /** A driver dragged out or leaving a car becomes a street ped that flees (the usual decision-maker response to EVENT_DRAGGED_OUT_CAR). */
  /** A driver put out of his car. `flee` is CTaskComplexSmartFleeEntity from the car (its stopped position, `safe`
   * units); without it the ped runs 8 s from the jacking. */
  spawnFleeing(modelRef:number|string,position:{x:number;y:number;z:number},heading:number,gang?:number,flee?:FleeCar,vitals?:PedVitals,onSettled?:(ped:Pedestrian|undefined)=>void){
  return this.spawnFromCar(modelRef,position,heading,gang,8,p=>this.fleeCar(p,flee),vitals,onSettled);
 }
 /** A driver leaving a parked car continues on foot with his existing model and health. */
 spawnParkedDriver(modelRef:number|string,position:{x:number;y:number;z:number},heading:number,gang?:number,vitals?:PedVitals,onSettled?:(ped:Pedestrian|undefined)=>void){
  return this.spawnFromCar(modelRef,position,heading,gang,0,p=>{p.loiter=false;},vitals,onSettled);
 }
 /** CGangWars::CreateDefendingGroup's ped spawn (and the host's authored CreateAttackWave): `count` gangsters of
  * `gang` in a ring 2 to 5 units round the path node nearest `center` (browser space), each on a kill task at the
  * player with a pistol, Micro SMG, shotgun or MP5 in turn and `accuracy` (90 − difficulty × 60), flagged
  * bPartOfAttackWave. Resolves to how many stood. */
 /** A gang war's attackers or defenders. CreateAttackWave (unreversed) is stood in for by a ring 2 to 5 units round the
  * nearest ped node. With `defenders`, `center` is CreateDefendingGroup's car node: each ped stands at the node plus
  * (sin, cos)(angle) × a random 0 to 3, plus 2 on both axes, on the ground found from 2 above the node. */
 /** `make`: an attack wave's arms and health (attackWaveComposition), each attacker taking weapon A or B by
  * attackWaveWeapon; without it (the defenders) the four guns go round in turn. `line`: CreateAttackWave's
  * formation (iOS 0x1001b112c), the group across its way in from `center` to the player (browser x, z): attacker i
  * stands (i − count/2) × 2 times 1.2 units along the perpendicular, 1.5 either way at random on each axis, on the
  * ground found from two units over the point (FindGroundZFor3DCoord; an attacker with none under him is not made). */
 async spawnAttackWave(gang:number,count:number,center:{x:number;y:number;z:number},accuracy:number,defenders=false,make?:{weapons:{a:number;b:number};difficulty:number;health:number;ammo:number},line?:{player:{x:number;z:number}}){
  const generation=this.attackWaveGeneration;
  const catalog=this.catalog;if(!catalog||this.disposed)return 0;
  const node=this.nearestNode(center);if(!node)return 0;
  const members=catalog.gangs[gang]??[];if(!members.length)return 0;
  const guns=[22,28,25,29];let spawned=0;
  for(let i=0;i<count;i++){
   if(this.disposed||generation!==this.attackWaveGeneration)return spawned;
   const model=this.gangRoster?.choose(gang)??members[Math.floor(Math.random()*members.length)];
   const angle=i*2*Math.PI/count;let x:number,z:number,top:number;
   if(defenders){x=center.x+Math.sin(angle)*Math.random()*3+2;z=-(-center.z+Math.cos(angle)*Math.random()*3+2);top=center.y+2;}
   else if(line){
    // Native: the perpendicular (player.y − point.y, point.x − player.x), normalised and 1.2 long.
    const px=-line.player.z-(-center.z),py=center.x-line.player.x,l=Math.hypot(px,py)||1,along=(i-Math.trunc(count/2))*2;
    const nx=center.x+px/l*1.2*along+Math.random()*3-1.5,ny=-center.z+py/l*1.2*along+Math.random()*3-1.5;
    x=nx;z=-ny;top=center.y+2;
   }
   else{const r=2+Math.random()*3;x=node.position[0]+Math.sin(angle)*r;z=-node.position[1]+Math.cos(angle)*r;top=node.position[2]+3;}
   const depth=line?100:6;
   if(!this.populationSpawnPosition(x,z,top,depth))continue;
   let built:{source:import('../render/NativeCharacter').CharacterSource;speeds:{walk:number;run:number;sprint:number};stats:{attack:number;defend:number;pedType?:string;decisionMaker?:number}},weapon:Awaited<Catalog['weapon']>|undefined;
   try{built={source:await catalog.character(model),speeds:await catalog.characterSpeeds(model),stats:await catalog.characterStats(model)};}catch{continue;}
   if(this.disposed||generation!==this.attackWaveGeneration)return spawned;
   const type=make?attackWaveWeapon(make.weapons,make.difficulty,Math.random()):guns[i%4];
   try{weapon=await catalog.armedWith(type);}catch{try{weapon=await catalog.armedWith(22);}catch{weapon=undefined;}}
   if(this.disposed||generation!==this.attackWaveGeneration)return spawned;
   // The terrain window can change while the model and weapon assets are loading.
   const position=this.populationSpawnPosition(x,z,top,depth);
   if(!position)continue;
   const p=this.createPed({position,heading:angle,source:built.source,officer:false,node,weapon,speed:built.speeds.walk,speeds:built.speeds,stats:built.stats,gang,modelRef:model,gunAccuracy:accuracy});
   p.attackWave=true;p.retaliate=KILL_PED_ON_FOOT_SECONDS;p.flee=0;this.chooseTarget(p);spawned++;
   if(make){p.health=make.health;p.weaponType=type;p.totalAmmo=make.ammo;}
  }
  return spawned;
 }
 /** CGangWars::AttackWaveOvercome: at most one attacker still living and none within 45 units of the player. */
 attackWaveOvercome(){
  let living=0,near=0;const pp=this.sim.player.position;
  for(const p of this.people){
   if(!p.attackWave)continue;
   if(p.health<=0){p.attackWave=false;continue;}
   living++;if(Math.hypot(p.actor.player.position.x-pp.x,p.actor.player.position.z-pp.z)<45)near++;
  }
  return living<=1&&near===0;
 }
 /** CGangWars::ReleasePedsInAttackWave: the attackers become ordinary peds (wandering again when `restoreWander`). */
 releaseAttackWave(restoreWander:boolean){
  this.attackWaveGeneration++;
  let released=0;
  for(const p of this.people){if(!p.attackWave)continue;p.attackWave=false;released++;if(restoreWander){p.retaliate=0;p.foe=undefined;}}
  return released;
 }
 /** Living attackers' browser positions, for the radar. */
 attackWavePositions(){return this.people.filter(p=>p.attackWave&&p.health>0).map(p=>({x:p.actor.player.position.x,z:p.actor.player.position.z,gang:p.gang}));}
 /** CGangWars::TellGangMembersTo: at a war's start every gangster then in the pool but the Families is given
  * CTaskComplexKillPedOnFoot at the player (GangWars.cpp:677-693), once; gangsters made later are not. At its end
  * they wander again. */
 tellGangMembersTo(warEnding:boolean){
  for(const p of this.people){
   if(p.gang===undefined||p.gang===1)continue;
   if(!warEnding){p.warFoe=true;continue;}
   p.warFoe=false;if(!p.attackWave){p.retaliate=0;p.foe=undefined;}
  }
 }
 /** CEventHandler::ComputeVehicleDiedResponse: the occupant of a car that blew up dies where he sat (health 0,
  * CTaskComplexDie by WEAPON_EXPLOSION with KO_shot_front). The ped stands in as the body at the seat and takes the
  * explosion at once. `scorched` distinguishes vehicle destruction from a shot victim leaving its car. */
 spawnDead(modelRef:number|string,position:{x:number;y:number;z:number},heading:number,gang?:number,recruit=false,scorched=false,corpse?:{armour?:number;accounted?:boolean},onSettled?:(ped:Pedestrian|undefined)=>void){
  // A recruit dies still a member of the group: CDarkel::RegisterKillByPlayer asks IsMember and counts him as one.
  // CPed::CreateDeadPedMoney returns at once for a ped that died bInVehicle (Ped.cpp:590-592): the body leaves no cash.
  return this.spawnFromCar(modelRef,position,heading,gang,0,p=>{
   if(recruit)p.follow=true;p.money=0;p.renderScorched=scorched;
   if(corpse?.armour!==undefined)p.armour=corpse.armour;
   if(corpse?.accounted)this.restoreDeadScriptPed(p);
   else this.damageCollider(p.collider.handle,1000,{x:Math.sin(heading),z:Math.cos(heading)},'explosion');
  },undefined,onSettled);
 }
 /** A driver the player dragged out (CEventDraggedOutCar answered by his decision maker, event 7; the car is the
  * one he lost). Only KILL_PED_ON_FOOT acts in the reversed handler: when the kill is appropriate (an unarmed victim
  * takes on an unarmed jacker) CreateStealCarBackSeq pauses 500 to 1500 ms or faces the jacker and shakes a fist,
  * then CTaskComplexStealCar runs at the car for 10 s; otherwise CTaskComplexSmartFleeEntity from the jacker for
  * good. A drawn flee or steal leaves no task: the victim walks off. Authored: re-entering and driving the car away.
  */
 /** Start streaming a driver's model while he is still being pulled out, so the ped he becomes is there the frame
  * the clip ends. */
 prefetchModel(modelRef:number|string){if(typeof modelRef==='string')void this.catalog?.character(modelRef).catch(()=>{});}
 /** Ordinary script IDs index peds.ide. Special slots supply their own
  * archive name and can be reassigned while the old read is in flight. */
 scriptPedestrianModel(model:number|string,specialName?:string){
  const id=typeof model==='number'?model:this.catalog?.pedModelId(model);
  if(id===undefined||id<=0||id>=SPECIAL_MODELS_RESOURCE_ID+SPECIAL_PED_MODELS)return undefined;
  let held:{catalog:Catalog;name:string}|undefined,cancelled=false;
  return {
   id,
   resident:()=>{
    const name=specialName??this.catalog?.pedModelName(id);
    return !!name&&(!!this.catalog?.loadedCharacter(name)||this.hasPopulationModelReference(name));
   },
   retain:async(owner:object)=>{
    const catalog=this.catalog??await this.catalogLoad;
    if(cancelled)return;
    // A direct numeric request can precede any slot binding. Use the resident
    // roster entry spawnScripted will select without assigning a name to the slot.
    const name=specialName?.toLowerCase()??(catalog&&id>=SPECIAL_MODELS_RESOURCE_ID
     ?catalog.modelNames[id%catalog.modelNames.length]:catalog?.pedModelName(id));
    if(!catalog||!name)throw new Error('Missing script pedestrian model '+id);
    held={catalog,name};
    await catalog.retainCharacter(name,owner);
   },
   release:(owner:object)=>{
    cancelled=true;
    held?.catalog.releaseCharacter(held.name,owner);
   },
  };
 }
 releasePoliceResponseModel(model:string){this.catalog?.releaseCharacter(model);}
 async loadPoliceResponseModel(model:string){
  const catalog=this.catalog??await this.catalogLoad;
  if(!catalog)throw new Error('Pedestrian catalog is not ready.');
  await catalog.retainCharacter(model);
 }
 spawnJacked(modelRef:number|string,position:{x:number;y:number;z:number},heading:number,gang:number|undefined,car:{position:()=>{x:number;y:number;z:number}},coach=false,lying?:{key:string;clip:import('../assets/ifp').NativeAnimation},onCreated?:()=>void,vitals?:PedVitals,onSettled?:(ped:Pedestrian|undefined)=>void,jacker?:NpcCarJacker){
  return this.spawnFromCar(modelRef,position,heading,gang,0,p=>{
   onCreated?.();
   // His response (flee, or come back for the car) once he is on his feet.
   this.layDragged(p,lying,()=>this.jackedResponse(p,modelRef,car,coach,jacker));
  },vitals,onSettled);
 }
 /** CTaskComplexCarSlowBeDraggedOutAndStandUp: the victim lies where CAR_jackedLHS leaves him, on the clip's last
  * frame, then CTaskSimpleGetUp (GETUP_FRONT, the jacked clips being ANIMATION_IS_FRONT) stands him up before `then`.
  * Before, he stood up at once as a fresh ped. */
 layDragged(p:Pedestrian,lying:{key:string;clip:import('../assets/ifp').NativeAnimation}|undefined,then?:()=>void){
  if(lying&&p.view.holdClipEnd(`dragged:${lying.key}`,lying.clip,JACKED_LIE_SECONDS)){
   const getUp=p.view.reactionDuration(getUpClip(lying.key))??1.37;
   p.down=JACKED_LIE_SECONDS+getUp;p.fallClip=lying.key;p.stuckUnderCar=false;setFallenCollider(p);
   p.onStood=then;
  }else then?.();
 }
 /** ComputeDraggedOutCarResponse once the driver is back on his feet. */
 private jackedResponse(p:Pedestrian,modelRef:number|string,car:{position:()=>{x:number;y:number;z:number}},coach:boolean,jacker?:NpcCarJacker){
   const source=jacker?.position??(()=>this.sim.player.position);
   const flee=(safe:number)=>{
    if(jacker){
     const origin=source();
     if(origin)this.startTrackedFlee(p,safe,origin,source);
    }else this.fleeFromPlayer(p,safe);
   };
   // ComputeDraggedOutCarResponse (0x4BCC7E): a driver pulled out of a COACHCARANIMS vehicle always flees.
   if(coach){flee(60);return;}
   const relationship=this.relationshipTo(p,jacker?.ped);
   const task=this.decide(p,EVENT.draggedOutCar,relationship,this.jackedRandom)??draggedOutDecisionTask(this.decisionMakerOf(modelRef)??p.decisionMaker,relationship,this.jackedRandom);
   if(task!==TASK.killPedOnFoot)return;
   if(!isKillTaskAppropriate({createdByMission:!!p.mission,holdsGun:this.holdsGun(p),attackerHoldsGun:jacker?this.holdsGun(jacker.ped):this.playerArmed()})){flee(100000);return;}
   const pause=this.jackedRandom()<.5;
   p.loiter=false;p.stealBack={phase:pause?'pause':'face',time:pause ? .5+this.jackedRandom() : 0,car,jacker:source,
    entry:jacker&&!p.mission&&!p.follow&&!p.crew?{vehicle:jacker.car,remaining:10}:undefined};
 }
 /** CTaskComplexRoadRage::CreateFirstSubTask (0x62E170): gangsters draw a pistol (2000 rounds); other drivers flip a
  * coin for a baseball bat (5), golf club (2) or shovel (6) (1 round). Then turn to face, shake fist, seek and fight. */
 spawnRoadRage(modelRef:number|string,position:{x:number;y:number;z:number},heading:number,gang?:number,vitals?:PedVitals,onSettled?:(ped:Pedestrian|undefined)=>void){
  return this.spawnFromCar(modelRef,position,heading,gang,0,p=>{
   p.loiter=true;p.rage={phase:'face',time:0};
   if(p.gang!==undefined)this.giveWeapon(p,WEAPON.pistol,2000);
   else if(Math.random()<.5){const melee=[5,2,6][Math.floor(Math.random()*3)];this.giveWeapon(p,melee,1);}
  },vitals,onSettled);
 }
 /** The pedstats default decision maker of a driver's model (0 gang member, 1 cop, 2 normal, 3 tough, 4 weak), once
  * its stats are loaded; a roster name is fetched on first ask. */
 decisionMakerOf(modelRef:number|string):number|undefined{
  const c=this.catalog;if(!c)return undefined;
  if(typeof modelRef==='number')return c.modelStats[modelRef%Math.max(1,c.modelStats.length)]?.decisionMaker;
  if(this.decisionMakers.has(modelRef))return this.decisionMakers.get(modelRef);
  this.decisionMakers.set(modelRef,undefined);
  void c.characterStats(modelRef).then(stats=>{this.decisionMakers.set(modelRef,stats.decisionMaker);}).catch(()=>{});
  return undefined;
 }
 private decisionMakers=new Map<string,number|undefined>();
 /** Rebuild a dead scripted ped in its death pose while preserving the existing damage and kill records. */
 restoreDeadScriptPed(p:Pedestrian){
  if(!this.people.includes(p))return;
  clearScriptArrest(p);
  p.health=0;p.corpseHitReady=false;p.deathState='dying';p.down=Infinity;p.order=undefined;p.fallClip=p.drowned?'drown':'ko_shot_front';p.stuckUnderCar=false;
  setFallenCollider(p);
  p.view.playReaction(p.fallClip,Infinity);
 }
 private spawnFromCar(modelRef:number|string,position:{x:number;y:number;z:number},heading:number,gang:number|undefined,flee:number,after:(p:Pedestrian)=>void,vitals?:PedVitals,onSettled?:(ped:Pedestrian|undefined)=>void){
  const catalog=this.catalog;if(!catalog||this.disposed)return false;
  // The ped who leaves a car is the one who sat in it, whichever roster his model came from: a packaged-roster driver
  // (the occupants' fallback before the zone roster streamed) swapped for a zone resident here turned the man CJ
  // dragged out into somebody else as he landed.
  gang??=pedTypeInfo({pedType:this.pedModelStats(modelRef)?.pedType}).gang;
  // CarSetPedOut/CarSetPedSlowDraggedOut retain the same CPed. Restore its wounds before callbacks or reactions.
  const ready=(p:Pedestrian)=>{if(vitals){p.health=vitals.health;p.armour=vitals.armour;}after(p);onSettled?.(p);};
  if(typeof modelRef==='string'){
   const release=this.holdVehiclePedInCensus({pedType:gang===undefined?this.pedModelStats(modelRef)?.pedType:undefined,gang,modelRef});
   // A zone roster driver keeps his model when dragged out (the ped catalog has it resident already).
   void Promise.all([catalog.character(modelRef),catalog.characterSpeeds(modelRef),catalog.characterStats(modelRef)]).then(([source,speeds,stats])=>{
    release();
    if(this.disposed){onSettled?.(undefined);return;}
    ready(this.createPed({position,heading,source,officer:false,node:this.nearestNode(position),flee,speed:speeds.walk,speeds,stats,modelRef,gang}));
   }).catch(error=>{
    release();
    if(!this.disposed)this.error=`Vehicle pedestrian ${modelRef}: ${String(error)}`;
    onSettled?.(undefined);
   });
   return true;
  }
  const modelIndex=modelRef;
  ready(this.createPed({position,heading,source:catalog.models[modelIndex%catalog.models.length],officer:false,node:this.nearestNode(position),flee,speeds:catalog.modelSpeeds[modelIndex%catalog.models.length],stats:catalog.modelStats[modelIndex%catalog.models.length],modelRef:modelIndex%catalog.models.length,gang}));return true;
 }
 private fleeCar(p:Pedestrian|undefined,flee?:FleeCar){
  if(!p||!flee)return;
  const origin=flee.vehicle?flee.vehicle():flee.from;
  if(!origin){p.flee=0;p.fleePlayer=undefined;return;}
  this.startTrackedFlee(p,flee.safe,origin,flee.vehicle);
 }
 private startTrackedFlee(p:Pedestrian,safe:number,origin:NativeV3,source?:FleeSourcePosition,duration=SMART_FLEE_SECONDS,lookTarget?:Pedestrian|'player'){
  const position=p.actor.player.position;
  p.flee=duration;p.fleeFrom={x:origin.x,z:origin.z};
  p.fleePlayer={safe,check:SMART_FLEE_CHECK_SECONDS,point:{...p.fleeFrom},
   tracked:{position:source,origin:{...origin},start:{...position,y:position.y+PED_ORIGIN_HEIGHT},duration,
    direction:wanderSector(position.x-origin.x,origin.z-position.z),path:{target:p.target,previousNode:p.previousNode}}};
  if(source&&!p.look&&!p.view?.inVehiclePose){
   this.startTrackedLook(p,3000,()=>{
    const point=source();if(!point)return undefined;
    const view=lookTarget==='player'?this.playerView():lookTarget?.view;
    return view?.headPosition()??point;
   },lookTarget==='player'?undefined:lookTarget);
  }
 }
 private startTrackedLook(p:Pedestrian,durationMs:number,position:FleeSourcePosition,target?:Pedestrian){
  p.lookTarget=target;p.lookAt=undefined;p.lookAtAttractor=false;
  const task=p.look=startLookAt(this.clock*1000,durationMs);
  p.trackedLook={task,position};
 }
 private startTrackedPedFlee(p:Pedestrian,threat:Pedestrian,safe:number,duration=SMART_FLEE_SECONDS){
  const origin=()=>{const q=threat.actor.player.position;return {...q,y:q.y+PED_ORIGIN_HEIGHT};};
  this.startTrackedFlee(p,safe,origin(),()=>this.people.includes(threat)?origin():undefined,duration,threat);
 }
 private startTrackedPlayerFlee(p:Pedestrian,safe:number){
  const origin=()=>{const q=this.sim.player.position;return {...q,y:q.y+PED_ORIGIN_HEIGHT};};
  this.startTrackedFlee(p,safe,origin(),origin,SMART_FLEE_SECONDS,'player');
 }
 startSeatedWitnessFlee(p:Pedestrian,source:FleeSourcePosition){
  const origin=source();
  if(origin)this.startTrackedFlee(p,60,origin,source);
 }
 /** SmartFleePoint checks both the latest accepted threat origin and the original pedestrian origin. */
 private stepTrackedFlee(p:Pedestrian,flee:NonNullable<Pedestrian['fleePlayer']>,tracked:TrackedFlee,dt:number,expired=false){
  const distanceSq=(a:NativeV3,b:NativeV3)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;
  const position=p.actor.player.position;
  if(tracked.position){
   const target=tracked.position();
   if(!target){p.flee=0;return;}
   flee.check-=dt;
   if(flee.check<=0){
    flee.check=SMART_FLEE_CHECK_SECONDS;
    if(distanceSq(target,tracked.origin)>=SMART_FLEE_TOLERANCE**2){
     tracked.origin={...target};p.fleeFrom={x:target.x,z:target.z};
     tracked.direction=wanderSector(position.x-target.x,target.z-position.z);
     this.pendingPanic.add(p);
     p.flee=tracked.duration;return;
    }
   }
  }
  const origin={...position,y:position.y+PED_ORIGIN_HEIGHT},safeSq=flee.safe**2;
  if(expired||(distanceSq(origin,tracked.origin)>safeSq&&distanceSq(origin,tracked.start)>safeSq)){
   p.flee=0;
   const {target,previousNode}=tracked.path;
   if(target!==p.target||previousNode!==p.previousNode){
    p.target=target;p.previousNode=previousNode;p.wanderDir=tracked.direction;p.allNodesBlocked=false;
   }
  }
 }
 private readonly pendingPanic=new Set<Pedestrian>();
 private currentEventPosition(event:Pedestrian['event']):FleeSourcePosition|undefined{
  if(!event)return;
  const {source,vehicleSource,type}=event;
  if(source)return ()=>{
   if(!this.people.includes(source))return;
   const q=source.actor.player.position;
   return {...q,y:q.y+PED_ORIGIN_HEIGHT};
  };
  if(vehicleSource)return vehicleSource;
  if(event.playerSource||type===EVENT.gunAimedAt||type===EVENT.shotFired)return ()=>{
   const q=this.sim.player.position;
   return {...q,y:q.y+PED_ORIGIN_HEIGHT};
  };
 }
 private deliverSeenPanickedPeds(){
  if(!this.pendingPanic.size)return;
  const panicked=[...this.pendingPanic];
  this.pendingPanic.clear();
  for(const source of panicked){
   if(!this.people.includes(source)||!this.answering(source))continue;
   if(!this.currentEventPosition(source.event)?.())continue;
   const a=source.actor.player.position;
   for(const witness of this.people){
    if(witness===source||witness.health<=0)continue;
    const b=witness.actor.player.position;
    if((a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2>=100)continue;
    const dm=this.scriptDecisionMaker?.(witness.decisionMaker)??this.catalog?.decisionMakers[witness.decisionMaker];
    const relationship=this.relationshipTo(witness,source),inVehicle=witness.view.inVehiclePose;
    const random=()=>this.damageRandom.next()/32768;
    if(!witness.look&&makeDecision(dm,EVENT.seenPanickedPed,relationship,inVehicle,random,[])===TASK.lookAt){
     this.startTrackedLook(witness,2000,()=>this.people.includes(source)?source.view.headPosition():undefined,source);
    }
    const task=makeDecision(dm,EVENT.seenPanickedPed,relationship,inVehicle,random);
    if(task===TASK.none)continue;
    this.noteEvent(witness,EVENT.seenPanickedPed);
    if(!this.answering(witness)||!this.takesPriority(witness,EVENT.seenPanickedPed,source))continue;
    const target=this.currentEventPosition(witness.event),at=target?.();
    if(!target||!at)continue;
    // The runner is the new event source; the replaced event's entity is the actual flee target.
    if(task===TASK.duckForever)this.startStandaloneDuck(witness,DUCK_FOREVER_SECONDS);
    else if(task===TASK.fleeEntity){
     this.startDirectFlee(witness,45,at,target);
     this.onFlee?.(witness,{...b});
    }else if(task===TASK.smartFleeEntity){
     witness.retaliate=0;
     this.startTrackedFlee(witness,45,at,target,SMART_FLEE_SECONDS,witness.event?.source);
    }else continue;
    witness.event={type:EVENT.seenPanickedPed,source};
   }
  }
 }
 /** The burning vehicle supplies the direct flee target; smart flee instead uses the ped's last vehicle. */
 vehicleOnFire(at:NativeV3,position:FleeSourcePosition=()=>at){
  for(const p of this.people){
   if(p.health<=0)continue;
   const q=p.actor.player.position;
   if((q.x-at.x)**2+(q.y+PED_ORIGIN_HEIGHT-at.y)**2+(q.z-at.z)**2>100)continue;
   const task=this.decide(p,EVENT.vehicleOnFire,RELATIONSHIP.neutral);
   if(task!==TASK.fleeEntity&&task!==TASK.smartFleeEntity&&task!==TASK.carDriveMissionFleeScene)continue;
   this.noteEvent(p,EVENT.vehicleOnFire);
   // Priority 54: a ped answering damage (65) keeps fighting.
   if(!this.takesPriority(p,EVENT.vehicleOnFire))continue;
   if(task===TASK.fleeEntity){p.event={type:EVENT.vehicleOnFire};this.startDirectFlee(p,15,at,position);continue;}
   const car=p.lastVehicle;
   if(!car||car.disposed)continue; // SmartFleeEntity has no first subtask without a source.
   this.startVehicleFireFlee(p,car,task===TASK.carDriveMissionFleeScene?60:15);
  }
 }
 /** SmartFleeEntity following a fire response. A seated crew supplies the burning car on exit. */
 startVehicleFireFlee(p:Pedestrian,car:NonNullable<Pedestrian['lastVehicle']>,safe=15){
  if(p.health<=0||car.disposed)return;
  p.event={type:EVENT.vehicleOnFire};p.retaliate=0;
  this.startTrackedVehicleFlee(p,car,safe);
 }
 private startTrackedVehicleFlee(p:Pedestrian,car:NonNullable<Pedestrian['lastVehicle']>,safe:number){
  const vehicle=()=>car.disposed?undefined:car.body.translation();
  this.startTrackedFlee(p,safe,car.body.translation(),vehicle);
 }
 private fleeingVehicleFire(p:Pedestrian){return p.flee>0&&p.event?.type===EVENT.vehicleOnFire;}
 /** A police crew member stepping out of a cop car (CCopPed type model and weapon); `lying`, one the player dragged
  * out, who lies on the jacked clip's last frame and gets up as any dragged-out driver does, an officer still. */
 async spawnOfficer(model:string,weapon:number,position:{x:number;y:number;z:number},heading:number,crew?:{unit:object;seat:number;roadblock?:boolean;crouchWhenShooting?:boolean},accuracy=60,cullExtraFarAway=false,lying?:{key:string;clip:import('../assets/ifp').NativeAnimation},vitals?:PedVitals,onCreated?:(ped:Pedestrian)=>void,canCreate?:()=>boolean,placement:'path'|'interior'|'ambush'|'vehicleExit'='path'){
  const catalog=this.catalog;if(!catalog||this.disposed)return false;
  // CCopPed always carries the pistol alongside the nightstick (weapon === 3 from waiting coppers still loads pistol).
  const gunId=weapon===WEAPON.nightstick?WEAPON.pistol:weapon;
  const [built,armed]=await Promise.all([catalog.character(model).then(async source=>({source,speeds:await catalog.characterSpeeds(model),stats:await catalog.characterStats(model)})),catalog.armedWith(gunId,true)]);
  const node=placement==='interior'?undefined:this.nearestNode(position);
  if(!node&&placement==='path'&&!crew?.roadblock||this.disposed||canCreate?.()===false)return false;
  const cop=this.createPed({position,heading,source:built.source,officer:true,node,weapon:armed,speeds:built.speeds,stats:built.stats,gunAccuracy:accuracy,modelRef:model});cop.crew=crew;
  if(vitals){cop.health=vitals.health;cop.armour=vitals.armour;}
  // CCopPed's constructor sets the shooting rate with the accuracy: 30/60 city, 70/68 SWAT, 60/76 FBI, 80/84 army.
  cop.shootingRate=({60:30,68:70,76:60,84:80} as Record<number,number>)[accuracy]??30;cop.cullExtraFarAway=cullExtraFarAway||!!crew?.roadblock;
  if(cop.cullExtraFarAway)cop.neededUntil=this.clock+10;
  if(crew?.roadblock){
   cop.copWeapon='pistol';
   cop.order={kind:'killPed',remaining:Infinity,roadblockGuard:true};
   if(cop.gun)cop.gun.root.visible=true;
   cop.flags={...cop.flags,stayInSamePlace:true,notAllowedToDuck:true};
   cop.crouchWhenShooting=crew.crouchWhenShooting??true;
  }
  if(lying)this.layDragged(cop,lying,()=>{});
  onCreated?.(cop);
  return cop.id;
 }
 /** CPopulation::CreateWaitingCoppers assigns KillPedOnFoot instead of the usual pursuit task. */
 spawnWaitingOfficer(model:string,wanted:number,position:{x:number;y:number;z:number},heading:number,canCreate:()=>boolean){
  return this.spawnOfficer(model,WEAPON.pistol,position,heading,undefined,60,false,undefined,undefined,p=>{
   p.copWeapon=wanted>1?'pistol':'unarmed';
   if(p.gun)p.gun.root.visible=p.copWeapon==='pistol';
   if(wanted>1){p.weaponType=WEAPON.pistol;p.totalAmmo=30000;}
   p.order={kind:'killPed',remaining:Infinity,exitAmbush:true};
  },canCreate,'ambush');
 }
 async spawnGangRoadblockGuards(positions:readonly {x:number;y:number;z:number}[],canCreate:()=>boolean){
  const catalog=this.catalog,strengths=this.pedTargets?.()?.gangStrengths;
  if(!catalog||!strengths||this.disposed)return;
  let model:string|undefined;
  for(let gang=0;gang<strengths.length&&!model;gang++){
   if(strengths[gang]>0)model=this.gangRoster?.choose(gang);
  }
  if(!model)return;
  const [source,speeds,stats]=await Promise.all([catalog.character(model),catalog.characterSpeeds(model),catalog.characterStats(model)]);
  if(this.disposed||!canCreate())return;
  // RemoveDistantCars passes GANG1 for a non-law car; the local gang determines the clothes, not the weapon pool.
  const weapons=await Promise.all(positions.map(async()=>{
   const type=randomGangWeapon(0,this.gangWeaponRandom);
   return {type,weapon:type?await catalog.armedWith(type):undefined};
  }));
  if(this.disposed||!canCreate())return;
  positions.forEach((position,i)=>{
   const {type,weapon}=weapons[i];
   const p=this.createPed({position,heading:Math.PI/2,source,officer:false,weapon,speeds,stats,gang:0,modelRef:model});
   p.neededUntil=this.clock+10;p.cullExtraFarAway=true;p.crouchWhenShooting=true;
   p.flags={stayInSamePlace:true,notAllowedToDuck:true};
   p.loiter=true;p.order={kind:'killPed',remaining:Infinity,roadblockGuard:true};
   p.retaliate=1;
   if(weapon){p.weaponType=type;p.totalAmmo=25001;}
  });
 }
 /** An ambulance or fire truck crew member stepping out (CEmergencyPed from CPopulation::AddPedInCar): unarmed, and
  * kept from the population manager while his unit holds him. */
 async spawnCrew(model:string,position:{x:number;y:number;z:number},heading:number,crew:{unit:object;seat:number;car:WorldCar;fleeFire?:boolean},vitals?:PedVitals,onCreated?:(ped:Pedestrian)=>void){
  const catalog=this.catalog;if(!catalog||this.disposed)return false;
  let built;
  try{built=await Promise.all([catalog.character(model),catalog.characterSpeeds(model),catalog.characterStats(model)]);}
  catch(error){if(!this.disposed)this.error=`Emergency crew pedestrian ${model}: ${String(error)}`;return false;}
  if(this.disposed)return false;
  const [source,speeds,stats]=built,node=this.nearestNode(position);
  const ped=this.createPed({position,heading,source,officer:false,node,speeds,stats,modelRef:model});if(vitals){ped.health=vitals.health;ped.armour=vitals.armour;}ped.lastVehicle=crew.car;ped.loiter=false;
  if(crew.fleeFire)this.startVehicleFireFlee(ped,crew.car);
  else ped.crew=crew;
  onCreated?.(ped);
  return ped.id;
 }
 /** The dead the accident manager hears of, by id. Positions are the renderer's. */
 deadPeds(){return this.people.filter(p=>p.health<=0).map(p=>{
  const left=p.view.bonePosition(41),right=p.view.bonePosition(51),head=p.view.bonePosition(5),pelvis=p.view.bonePosition(1);
  return {id:p.id,position:{...p.actor.player.position},mission:!!p.mission,allowMedics:!p.noMedics,
   submerged:!!p.drowning||!!p.drowned||this.submerged(p),headless:false,fading:p.fadeOut,
   treatmentPoint:left&&right?left.add(right).multiplyScalar(.5):undefined,
   facingPoint:head&&pelvis?head.add(pelvis).multiplyScalar(.5):undefined};
 });}
 pedExists(id:number){return this.people.some(p=>p.id===id);}
 /** A crew member's tasks as a sequence; none leaves him to his own devices. */
 crewOrders(id:number,orders:ScriptedPedOrder[]){const p=this.people.find(p=>p.id===id);if(p)this.giveSequence(p,orders,false);}
 crewState(id:number){const p=this.people.find(p=>p.id===id);return p&&{position:{...p.actor.player.position},busy:!!p.sequence||!!p.order,alive:p.health>0,down:p.down>0||p.stealth!==undefined,health:p.health,armour:p.armour??0};}
 crewLookAtCasualty(id:number,casualty:number){
  const medic=this.people.find(p=>p.id===id),body=this.people.find(p=>p.id===casualty);
  if(!medic||!body)return;
  this.startTrackedLook(medic,5000,()=>{
   if(!this.people.includes(body))return undefined;
   const q=body.actor.player.position;
   return body.view.headPosition()??{...q,y:q.y+PED_ORIGIN_HEIGHT};
  },body);
 }
 setCrewHeading(id:number,heading:number){
  const p=this.people.find(p=>p.id===id);if(p)p.actor.player.heading=heading;
 }
 /** CTaskComplexTreatAccident's m_nDeathTimeMS = now: the body's 30 s to fading start again. */
 holdDead(id:number){const p=this.people.find(p=>p.id===id);if(p&&p.health<=0)p.deadTime=0;}
 /** CTaskSimpleGiveCPR::ReviveDeadPed's CEventRevived, answered by CEventHandler::ComputeReviveResponse: health 100,
  * the ped's collision back, then CTaskComplexGetUpAndStandStill from the pose he died in (CTaskSimpleGetUp: the front
  * or back get-up by that clip), and his wander after. CTX_GLOBAL_SAVED is not voiced (no speech banks). */
 revive(id:number){
  const p=this.people.find(p=>p.id===id);if(!p||p.health>0||p.fadeOut||p.drowned)return false;
  p.health=100;p.corpseHitReady=false;p.deathState=undefined;p.renderScorched=false;p.deadTime=0;p.onFire=0;p.flee=0;p.fleePlayer=undefined;p.event=undefined;p.order=undefined;p.sequence=undefined;
  const lying=p.view.reactionName??p.fallClip??'ko_shot_front';p.fallClip=lying;
  p.down=p.view.reactionDuration(getUpClip(lying))??1.37;p.stuckUnderCar=false;
  return true;
 }
 /** A police unit's living crew on foot. */
 /** The police dropped this unit: its crew on foot lose the car's protection from the population manager. */
 releaseCrew(unit:object){for(const p of this.people)if(p.crew?.unit===unit)p.crew=undefined;}
 footCrew(unit:object){return this.people.filter(p=>p.crew?.unit===unit&&p.health>0&&!this.fleeingVehicleFire(p)).map(p=>({id:p.id,seat:p.crew!.seat,health:p.health,armour:p.armour??0,position:{...p.actor.player.position},down:p.down>0||p.stealth!==undefined,pursuing:this.activePursuitArrest(p),seekingFormerCar:!!p.pursuitCarSeek}));}
 /** CTaskComplexGoToCarDoorAndStandStill: run to a car door point, walking within 4 units; undefined resumes the pursuit. */
 /** An officer's go-to; with `arrive` (CTaskComplexGoToPointAndStandStill's radius) the task ends on arrival. */
 sendOfficer(id:number,point?:{x:number;z:number},walk=false,arrive?:number){const p=this.people.find(p=>p.id===id);if(p)p.goTo=point&&{...point,walk,arrive};}
 /** The cop reached the door: the car's entry sequence takes over from the street ped. */
 boardOfficer(id:number,onBoard?:(ped:Pedestrian)=>void){
  const i=this.people.findIndex(p=>p.id===id);if(i<0)return false;
  const ped=this.people[i];this.remove(ped);this.people.splice(i,1);onBoard?.(ped);return true;
 }
 /** A follower climbs into a passenger seat: leaves the street, keeping crew state for the ride. */
 boardPassenger(id:number){
  const i=this.people.findIndex(p=>p.id===id);if(i<0)return undefined;
  const [p]=this.people.splice(i,1);this.remove(p);
  // The same ped rides and gets out: CPed keeps his weapons, health and gang in the car.
  return {modelRef:p.modelRef,follow:p.follow,gang:p.gang,keep:this.vehiclePedKeep(p)};
 }
 private vehiclePedKeep(p:Pedestrian):PassengerKeep{
  return {weapon:p.weapon,health:p.health,armour:p.armour,id:p.id,pedType:pedTypeName(p),gang:p.gang,gangClips:p.gang!==undefined,slot:p.follow?p.followSlot:undefined,
   defendMult:p.defendMult,noCriticalHits:p.noCriticalHits,neverTargeted:p.neverTargeted,canBeShotInVehicle:p.flags?.canBeShotInVehicle,
   proofs:p.proofs&&{...p.proofs},onlyDamagedByPlayer:p.onlyDamagedByPlayer,bulletProofVest:p.bulletProofVest};
 }
 keepEscapeDriver(p:Pedestrian):EscapeDriverKeep{
  const keep=this.vehiclePedKeep(p);
  return {...keep,decisionMaker:p.decisionMaker,totalAmmo:p.totalAmmo,money:p.money,wantedByPolice:p.wantedByPolice||keep.pedType==='CRIMINAL'};
 }
 restoreEscapeDriver(p:Pedestrian,keep:EscapeDriverKeep){
  this.restoreVehiclePed(p,keep);
  p.decisionMaker=keep.decisionMaker;p.wantedByPolice=keep.wantedByPolice;
  if(p.health>0){
   p.money=keep.money;
   if(keep.weapon)this.giveWeapon(p,keep.weapon.info.type,keep.totalAmmo??0);
   p.totalAmmo=keep.totalAmmo;
  }
 }
 /** The model a script ped id stands for: its peds.ide row's name where the depot carries that model, so the
  * story's Ballas, Families and the rest are built as themselves rather than from the civilian roster (which a
  * number otherwise indexes). An id with no model in the depot, or a name, is handed back as it came. */
 async scriptPedModel(modelRef:number|string):Promise<number|string>{
  if(typeof modelRef!=='number')return modelRef;
  const catalog=this.catalog??await this.catalogLoad;const name=catalog?.pedModelName(modelRef);
  return name&&catalog!.hasModel(name)?name:modelRef;
 }
 /** The pedstats heading rate for an attached scripted model, loaded with the same character catalog. */
 async scriptPedModelHeadingRate(modelRef:number|string){
  return (await this.scriptPedModelStats(modelRef))?.headingChange??7.5;
 }
 /** The same pedstats used on foot, retained while a script's ped has no walking body. */
 async scriptPedModelStats(modelRef:number|string){
  const c=this.catalog??await this.catalogLoad;if(!c)return undefined;
  return typeof modelRef==='number'?c.modelStats[modelRef%Math.max(1,c.modelStats.length)]:c.characterStats(modelRef);
 }
 /** peds.ide/pedstats metadata for a drawn traffic model, without requesting its DFF again. Numeric models here
  * index the shared packaged civilian roster, as VehicleOccupants.driverModel does. */
 pedModelStats(model:number|string){const c=this.catalog;return !c?undefined:typeof model==='number'?c.modelStats[model%Math.max(1,c.modelStats.length)]:c.pedModelStats(model);}
 /** CPopulation::AddPed (0x612710) through a script's CREATE_CHAR: the model loaded, the ped stood where the
  * script says and flagged PED_MISSION, so the population manager leaves it alone until the script lets go.
  * Resolves to nothing when the model cannot be loaded, which is the handle the script then finds empty. */
 async spawnScripted(modelRef:number|string,position:{x:number;y:number;z:number},heading:number,reground=false,pedType?:number,beforePublish?:()=>void){
  // CREATE_CHAR never fails for want of the model: the script streamed it first. A script that runs before the
  // browser's ped catalog has finished loading waits for it instead of losing the ped.
  const catalog=this.catalog??await this.catalogLoad;if(!catalog||this.disposed)return undefined;
  // CPopulation::AddPed can create a standing ped before any paths are loaded. The wander task picks its own node.
  let made:Pedestrian|undefined;
  if(typeof modelRef==='number'){
   const index=((modelRef%catalog.models.length)+catalog.models.length)%catalog.models.length;
   beforePublish?.();
   made=this.createPed({position,heading,source:catalog.models[index],officer:false,speed:0,speeds:catalog.modelSpeeds[index],stats:catalog.modelStats[index],modelRef:index});
  }else{
   let built:{source:import('../render/NativeCharacter').CharacterSource;speeds:{walk:number;run:number;sprint:number};stats:{attack:number;defend:number;temper?:number}};
   try{built={source:await catalog.character(modelRef),speeds:await catalog.characterSpeeds(modelRef),stats:await catalog.characterStats(modelRef)};}
   catch{return undefined;}
   if(this.disposed)return undefined;
   beforePublish?.();
   made=this.createPed({position,heading,source:built.source,officer:false,speed:0,speeds:built.speeds,stats:built.stats,modelRef});
  }
  made.mission=true;made.noMedics=true;made.flee=0;made.order=this.defaultOrder(made);made.scriptPedType=pedType;
  // m_bIsStaticWaitingForCollision: a mission ped made where no collision is streamed in (a patient or a criminal
  // hundreds of units off) stands where it was made until there is ground under it, rather than falling for ever.
  made.collisionWait={seconds:0,reground};
  return made;
 }
 /** CPed::ProcessBuoyancy's physicalFlags.bSubmergedInWater: the origin, a unit above the feet, 0.6 under the
  * surface, which is the same test the drowning pass makes. */
 submerged(ped:Pedestrian){
  const q=ped.actor.player.position,water=this.waterLevel?.(q.x,-q.z);
  return water!==undefined&&q.y+PED_ORIGIN_HEIGHT+0.6<water;
 }
 /** CTheScripts::IsPedStopped for a ped on foot: standing in place, on the ground, and not shifting. */
 standingStill(ped:Pedestrian){return !ped.air&&ped.landing===undefined&&ped.down===0&&ped.actor.player.speed<=0.01;}
 /** Whether the ped is where the camera can see it, which the population pass already decides. */
 onScreen(ped:Pedestrian){
  const {x,y,z}=ped.actor.player.position;
  return !this.canSpawn({x,y:y+PED_ORIGIN_HEIGHT,z},PED_BOUND_RADIUS);
 }
 /** A script's task, carried out. CTaskComplexWanderStandard is what a street ped does unasked, so wandering
  * is the absence of an order; CTaskComplexDie kills the ped whatever it is proof against, because the task is
  * not damage; a smart flight sets the same flee the browser's own jacking and fright already use. */
 /** A round from a shooter the peds do not hold themselves (a script's drive-by rider) meeting a ped's collider: the
  * ped takes it and reacts as it does to one of the peds' own rounds, unless proofed or only the player may hurt it.
  * Whether the collider was a ped's. */
 /** FireOneInstantHitRound: no creator or corpse treatment; type 52 retains the captured nonplayer-source critical branch. */
 instantHitRound(collider:number,damage:number,direction:{x:number;z:number},end:Vector3,piece?:number){
  const victim=this.people.find(other=>other.collider.handle===collider);if(!victim)return false;
  if(victim.health>0)this.applyNpcBullet(victim,damage,52,direction,end,piece);
  return true;
 }
 bulletHit(collider:number,damage:number,weapon:number,direction:{x:number;z:number},end:Vector3,piece?:number){
  const victim=this.people.find(other=>other.collider.handle===collider);if(!victim)return false;
  this.applyNpcBullet(victim,damage,weapon,direction,end,piece);return true;
 }
 /** GenerateDamageEvent's acceptance, rather than bulletHit's collider recognition, for NPC impact effects. */
 npcBulletHit(collider:number,damage:number,weapon:number,direction:{x:number;z:number},end:Vector3,piece?:number,shooter?:NpcBulletShooter){
  const victim=this.people.find(other=>other.collider.handle===collider);
  return !!victim&&this.applyNpcBullet(victim,damage,weapon,direction,end,piece,undefined,shooter);
 }
 private npcBulletSourceBlocked(victim:Pedestrian,shooter:NpcBulletShooter|undefined,weapon:number){
  if(!shooter)return false;
  // DoBulletImpact excludes equal noncivilian types even on corpses. AffectsPed's group gate is live-only.
  if(sameNonCivilianPedType(victim,shooter))return true;
  return victim.health>0&&weapon!==WEAPON.explosion&&(!!victim.follow&&!!shooter.follow||!!this.sameScriptGroup?.(victim,shooter.damageSource??shooter));
 }
 private applyNpcBullet(victim:Pedestrian,damage:number,weapon:number,direction:{x:number;z:number},end:Vector3,piece?:number,shooter?:Pedestrian,source:NpcBulletShooter|undefined=shooter){
  // DoBulletImpact's same-type gate precedes GenerateDamageEvent, including for a corpse.
  if(this.npcBulletSourceBlocked(victim,source,weapon))return false;
  if(victim.health<=0){this.damageCollider(victim.collider.handle,damage,direction,'bullet',{weapon,point:end,piece,byPlayer:false});return true;}
  if(pedProofedAgainst(victim,'bullet')||!npcDamageReaches(victim,shooter??{},weapon,true,piece??this.hitPiece(victim,end)))return false;
  victim.lastDamagedBy=source?{ped:source.damageSource??source}:{};
  if(shooter)this.noteEvent(victim,EVENT.damage);
  // AccountForPedDamageStats always applies victim weakness. A foot shooter also supplies its response task context.
  const dealt=shooter?this.pedOnPedDamage(victim,shooter,damage,weapon):pedDamageFactor(damage,victim.defendMult);
  const response=spendPedArmourFloat32(dealt,victim.armour,weapon),beforeHealth=Math.fround(victim.health);
  victim.armour=response.armour;victim.health=npcFootBulletCritical(victim,weapon,piece??this.hitPiece(victim,end))?0:healthAfterFloat32(victim.health,response.damageHealth);
  const healthResponse=victim.health===0?beforeHealth:response.damageHealth;
  if(healthResponse+response.damageArmour>0)victim.lastWeaponDamage=weapon;
  if(this.keepCPRAfterDamage(victim))return true;
  if(!victim.health)this.onKill?.({id:victim.id,...pedTypeInfo(victim),recruit:playerGroupMember(this,victim),byPlayer:false},victim);
  const vq=victim.actor.player.position,vfrom={x:vq.x-direction.x,z:vq.z-direction.z};
  this.applyReaction(victim,this.damageReaction(victim,weapon,healthResponse,vfrom,end,false,undefined,false,piece,response.damageArmour),vfrom,shooter);
  if(victim.health>0&&shooter&&(victim.officer||!victim.mission||this.scriptDecisionMaker?.(victim.decisionMaker)))this.damageResponse(victim,weapon,shooter);
  return true;
 }
 giveOrder(ped:Pedestrian,order:ScriptedPedOrder){this.giveSequence(ped,[order],false,false);}
 /** CTaskComplexSequence through PERFORM_SEQUENCE_TASK: the tasks run in the order they were added, and a
  * repeating sequence starts again at the first when the last one ends. Each sequence the script records holds
  * eight tasks at most; nested ones arrive run inline, so the list can be longer. PERFORM_SEQUENCE_TASK_FROM_PROGRESS
  * starts part way in (`start`), and a repeat still starts again from the first. */
 giveSequence(ped:Pedestrian,orders:readonly ScriptedPedOrder[],repeat:boolean,sequence=true,start=0){
  if(ped.health<=0)return;
  // CPedIntelligence::SetTaskDuringLife replaces the primary task, so whatever the ped was busy with stops:
  // an attractor it had queued for, and a road crossing it had begun.
  if(ped.attract)this.leaveAttractor(ped);
  ped.crossing=undefined;ped.routeStop=undefined;
  // CTaskSimpleAnim::MakeAbortable on the script's command event: a clip the old task plays blends out with it, a looped
  // one included (SWEET1B's couch dealer sat in BJ_COUCH_LOOP_P through TASK_KILL_CHAR_ON_FOOT and never got up).
  if(ped.order?.kind==='playAnim'&&ped.view.reactionName===ped.order.clip)ped.view.clearReaction();
  clearScriptArrest(ped);
  ped.sequence={orders:[...orders],at:Math.min(Math.max(0,start),orders.length),repeat,sequence};
  this.startNextOrder(ped);
 }
 /** CTaskComplexSequence::m_CurrentTaskIndex of the ped's script sequence (GET_SEQUENCE_PROGRESS), -1 with none: a
  * single task given on its own is no sequence. */
 sequenceProgress(ped:Pedestrian){const s=ped.sequence;return s?.sequence?s.at-1:-1;}
 private stepPlanarFlee(p:Pedestrian,dt:number){
  if(p.fleePlayer&&!p.fleePlayer.direct&&p.flee>0&&p.fleeFrom){
    const f=p.fleePlayer,player=f.from?f.from.actor.player.position:f.point??this.sim.player.position,q=p.actor.player.position;f.check-=dt;
    // The legacy planar flee only retargets; the native panic event also needs the receiver's current event source.
    if(f.check<=0){f.check=SMART_FLEE_CHECK_SECONDS;if(Math.hypot(player.x-p.fleeFrom.x,player.z-p.fleeFrom.z)>=SMART_FLEE_TOLERANCE)p.fleeFrom={x:player.x,z:player.z};}
    if(Math.hypot(q.x-p.fleeFrom.x,q.z-p.fleeFrom.z)>=f.safe)p.flee=0;
   }
 }
 /** Begin the sequence's next task, skipping past the ones that are over as soon as they start. A repeating
  * sequence of nothing but those would never yield, so it is given one pass through its tasks. */
 private startNextOrder(ped:Pedestrian){
  // A patrol's clip at a point is over: on to the route's next point, or past its end to the sequence.
  const resume=ped.order?.kind==='playAnim'?ped.order.resume:undefined;
  if(resume&&nextRoutePoint(resume)){ped.order=resume;return;}
  for(let step=0,steps=ped.sequence?.orders.length??0;step<=steps;step++){
   const sequence=ped.sequence;
   if(!sequence){ped.order=this.defaultOrder(ped);return;}
   if(sequence.at>=sequence.orders.length){
    if(!sequence.repeat){ped.sequence=undefined;ped.order=this.defaultOrder(ped);return;}
    sequence.at=0;
   }
   this.applyOrder(ped,sequence.orders[sequence.at++]);
   if(ped.order)return;
  }
  ped.sequence=undefined;ped.order=this.defaultOrder(ped);
 }
 /** TASK_PRIMARY_DEFAULT for a ped with no primary task. CPed's constructor sets the looped CTaskSimpleStandStill
  * (Ped.cpp), and only CPopulation::AddPed with makeWander swaps in the wander. So a ped a script made stands where
  * it is between the script's tasks, and a street ped goes back to wandering. */
 private defaultOrder(ped:Pedestrian):Pedestrian['order']{
  return ped.mission&&!ped.scriptWanders?{kind:'standStill',remaining:Number.POSITIVE_INFINITY,isDefault:true}:undefined;
 }
 /** A script's task, carried out. CTaskComplexWanderStandard is what a street ped does unasked, so wandering
  * is the absence of an order; CTaskComplexDie kills the ped whatever it is proof against, because the task is
  * not damage; a smart flight sets the same flee the browser's own jacking and fright already use. */
 private applyOrder(ped:Pedestrian,order:ScriptedPedOrder){
  if(ped.order?.kind==='chat'&&ped.view.reactionName===CHAT_CLIP)ped.view.clearReaction();
  ped.order=undefined;ped.scriptWanders=order.kind==='wander';
  // A clip a script left on its last frame holds the pose until the ped's next task replaces it.
  if(ped.heldScriptClip!==undefined){if(ped.view.reactionName===ped.heldScriptClip)ped.view.clearReaction();ped.heldScriptClip=undefined;}
  switch(order.kind){
   case 'standStill':ped.order={kind:'standStill',remaining:order.seconds};ped.flee=0;ped.loiter=false;break;
   // The script's point is (x, y, z) up; the renderer's is (x, z, -y) with y up.
   case 'goToPoint':ped.order={kind:'goToPoint',x:order.x,z:-order.y,y:order.z>MAP_Z_LOW_LIMIT?order.z:undefined,moveState:order.moveState,
    radius:order.radius,moveStateRadius:order.moveStateRadius,remaining:order.seconds,targetSides:0,mapAttractor:order.mapAttractor};ped.flee=0;ped.loiter=false;break;
   // The script's degrees clockwise from north are the browser's yaw plus half a turn.
   case 'achieveHeading':ped.order={kind:'achieveHeading',heading:order.degrees*Math.PI/180+Math.PI};break;
   case 'slideToCoord':ped.order={kind:'slideToCoord',x:order.x,z:-order.y,heading:order.degrees*Math.PI/180+Math.PI,speed:order.speed,remaining:SLIDE_DURATION};ped.flee=0;ped.loiter=false;break;
   case 'abseil':{
    ped.order={kind:'abseil',x:order.x,z:-order.y,top:order.z,share:0,seconds:0};ped.flee=0;ped.loiter=false;
    // CTaskSimpleAbseil's clip, from the ped block.
    if(!ped.view.hasReaction('abseil'))void this.catalog?.scriptAnimation('ped','abseil').then(animation=>{if(animation&&!this.disposed)ped.view.installReactions({abseil:animation});});
    break;
   }
   // Wandering is what the ped does with no task at all, so it ends the sequence rather than joining it.
   case 'wander':ped.sequence=undefined;ped.flee=0;ped.loiter=false;ped.evacuating=false;this.chooseTarget(ped);break;
   case 'killPed':{
    const target=this.resolveScriptPed?.(order.target);if(!target)break;
    ped.order={kind:'killPed',foe:target==='player'?undefined:target,remaining:order.seconds};
    ped.flee=0;ped.fleePlayer=undefined;ped.loiter=false;ped.foe=ped.order.foe;ped.retaliate=Math.max(ped.retaliate,1);
    break;
   }
   case 'arrestPed':
    ped.order={kind:'arrestPed',target:order.target};
    ped.flee=0;ped.fleePlayer=undefined;ped.loiter=false;ped.goTo=undefined;
    ped.retaliate=0;ped.foe=undefined;ped.fight=undefined;ped.walkRound=undefined;ped.seekRoute=undefined;
    break;
   case 'playAnim':{
    const clip=order.name.toLowerCase(),own={kind:'playAnim' as const,clip,loop:order.loop,hold:order.keepLastFrame,uninterruptable:order.uninterruptable,release:!!order.release,
     finishFade:!!order.finishFade,remaining:order.seconds,started:false,elapsed:0,onClipFinished:order.onClipFinished,
     cprInitialHealth:order.giveCPR?Math.fround(ped.health):undefined};
    ped.order=own;ped.flee=0;ped.loiter=false;
    const catalog=this.catalog;
    // A PED clip may already be on the ped; any other is fetched from its block and put on it once read. A block or
    // clip that is not there ends the task.
    if(!ped.view.hasReaction(clip)||order.file.toLowerCase()!=='ped'){
     const loading=catalog?.scriptAnimation(order.file,order.name)??Promise.resolve(undefined);
     void loading.then(animation=>{
      if(this.disposed||ped.order!==own)return;
      if(!animation){this.startNextOrder(ped);return;}
      ped.view.installReactions({[clip]:animation});own.started=false;
     });
     own.started=true;own.elapsed=-1;
    }
    break;
   }
   // g_ikChainMan.LookAt through the trigger task, which ends at once: the look outlives it.
   case 'lookAt':{
    const target=this.resolveScriptPed?.(order.target);if(!target)break;
    ped.lookTarget=target==='player'?undefined:target;ped.lookAt=undefined;ped.lookAtAttractor=false;
    ped.look=startLookAt(this.clock*1000,order.seconds*1000);
    break;
   }
   case 'clearLookAt':this.clearLookAt(ped);break;
   // CTaskComplexEvasiveDiveAndGetUp with its heading first (the dive's way, script x and y): the evasive dive the
   // ped already makes from cars, with the script's time lying down.
   case 'diveAndGetUp':
    ped.evade={kind:'dive',phase:'turn',time:0,heading:Math.atan2(order.x,-order.y),avoid:{x:order.x,z:-order.y},lie:order.seconds};
    ped.order={kind:'dive'};
    break;
   case 'lookAtPoint':
    ped.lookTarget=undefined;ped.lookAt={x:order.x,y:order.z,z:-order.y};ped.lookAtAttractor=false;
    ped.look=startLookAt(this.clock*1000,order.seconds*1000);
    break;
   case 'threatScanner':ped.threatScanner={onFoot:order.onFoot,inCar:order.inCar,duringScriptTask:order.duringScriptTask};break;
   case 'decisionMaker':ped.decisionMaker=order.index;break;
   case 'pickUpObject':order.take();break;
   case 'stayInSamePlace':this.setFlag(ped,'stayInSamePlace',order.state);break;
   case 'kindaStayInSamePlace':this.setFlag(ped,'kindaStayInSamePlace',order.state);break;
   case 'ignoreWeaponRange':this.setFlag(ped,'ignoreWeaponRange',order.state);break;
   case 'jump':{
    // CTaskSimpleJump::ProcessPed at the launch: TestForClimb (isLaunch) for a hold ahead, which the climb takes.
    const world=this.sim.climbWorld,durations=this.sim.climbDurations,native=this.pedClimbState(ped);
    const found=world&&durations?testForClimb(world,native,true):undefined;
    ped.flee=0;ped.loiter=false;ped.order={kind:'jumping'};
    if(found&&found!=='invalid'&&durations){ped.climb=new NativeClimbTask(found.entity,found.hold,initialClimbHeight(found.hold.position,native.position,false),order.forceClimb,durations);break;}
    // CTaskSimpleJump::Launch: a force of 8.5 for a high jump (m_UsePlayerLaunchForce, or a member of the player's
    // group) and 4.5 otherwise over the ped's mass, and a standing ped is given 0.1 a frame along its heading.
    const force=order.highJump||!!ped.follow?8.5:4.5,vz=force/PED_MASS*50,h=ped.actor.player.heading;
    ped.air={vz,minVz:0,seconds:0,h:{x:Math.sin(h)*.1*50,z:Math.cos(h)*.1*50},forceClimb:order.forceClimb};
    break;
   }
   case 'roll':{
    const own={kind:'rolling' as const,clip:order.clip,elapsed:0,ready:ped.view.hasReaction(order.clip)};
    ped.order=own;ped.flee=0;ped.loiter=false;
    if(own.ready)ped.view.playReaction(own.clip,ped.view.reactionDuration(own.clip)??1);
    else void (this.catalog?.scriptAnimation('PED',order.clip)??Promise.resolve(undefined)).then(animation=>{
     if(this.disposed||ped.order!==own)return;
     if(!animation){this.startNextOrder(ped);return;}
     ped.view.installReactions({[own.clip]:animation});own.ready=true;ped.view.playReaction(own.clip,ped.view.reactionDuration(own.clip)??1);
    });
    break;
   }
   case 'sitDown':ped.flee=0;ped.loiter=false;ped.order={kind:'sitting',phase:'pre',time:0,until:.1,idleMs:order.idleMs};break;
   case 'fallAndGetUp':ped.flee=0;ped.loiter=false;ped.order={kind:'fallingDown'};this.scriptFall(ped,order.clip,order.lieMs);break;
   case 'goToPointShooting':{
    // Aiming at a point, there is no ped to look for.
    const point=order.aimOnly&&order.aimPoint&&order.target===-1?{x:order.aimPoint.x,y:order.aimPoint.z,z:-order.aimPoint.y}:undefined;
    const resolved=point?undefined:this.resolveScriptPed?.(order.target);if(!point&&!resolved)break;
    // CTaskComplexGoToPointAiming::CreateFirstSubTask: a weapon aimed with the arm walks with CTaskSimpleUseGun aiming;
    // one that can aim and fires instantly or over an area aims with CTaskSimpleGunControl (NONE, 600000 ms); anything
    // else (unarmed, melee, a thrown weapon, the camera) only walks.
    const info=ped.weapon?.info;
    const aimBranch=order.gunControlRadius===undefined?undefined:!info?'walk':hasWeaponFlag(info,WEAPON_FLAG.aimWithArm)?'arm'
     :hasWeaponFlag(info,WEAPON_FLAG.canAim)&&(info.fire==='instant'||info.fire==='area')?'gunControl':'walk';
    ped.order={kind:'goToPointShooting',x:order.x,z:-order.y,y:order.z>MAP_Z_LOW_LIMIT?order.z:undefined,moveState:order.moveState,
     radius:aimBranch==='gunControl'?order.gunControlRadius!:order.radius,
     target:resolved&&resolved!=='player'?resolved:undefined,player:resolved==='player',aimOnly:order.aimOnly,point,aimBranch,
     remaining:aimBranch==='gunControl'?GUN_CONTROL_AIM_SECONDS:undefined};ped.flee=0;ped.loiter=false;
    break;
   }
   case 'seekAiming':{
    const target=this.resolveScriptPed?.(order.target);if(!target)break;
    ped.order={kind:'seekAiming',target:target==='player'?undefined:target,seekRadius:order.seekRadius,aimRadius:order.aimRadius,phase:'seek',remaining:SEEK_ENTITY_MAX_SECONDS};ped.flee=0;ped.loiter=false;
    break;
   }
   case 'gunAt':{
    // An unarmed ped has no gun to control: the task is over at once.
    if(!ped.weapon&&ped.weaponType===undefined)break;
    let target:Pedestrian|undefined,player=false;
    if(order.target!==undefined){const resolved=this.resolveScriptPed?.(order.target);if(!resolved)break;if(resolved==='player')player=true;else target=resolved;}
    ped.order={kind:'gunAt',point:order.point&&{x:order.point.x,y:order.point.z,z:-order.point.y},target,player,fire:order.fire,remaining:order.seconds};
    ped.flee=0;ped.loiter=false;
    break;
   }
   case 'destroyCar':
    // IsTypeMelee on the active weapon: no gun (or a melee weapon, types below 16) fights the car with fists.
    ped.order={kind:'destroyCar',vehicle:order.vehicle,melee:!ped.weapon&&(ped.weaponType===undefined||ped.weaponType<16),phase:'first',remaining:0};
    ped.flee=0;ped.loiter=false;
    break;
   case 'mobilePhone':this.onScriptPhone?.(ped);ped.order={kind:'standStill',remaining:Number.POSITIVE_INFINITY};ped.flee=0;ped.loiter=false;break;
   case 'duck':
    ped.actor.player.crouched=order.crouch;
    if(order.seconds!==undefined)ped.order={kind:'duckFor',remaining:order.seconds};
    break;
   case 'chat':{
    const resolved=this.resolveScriptPed?.(order.partner);if(!resolved)break;
    this.startPartnerChat(ped,resolved==='player'?undefined:resolved,order.chatter);
    break;
   }
   case 'swim':ped.order={kind:'swim',target:{x:order.x,y:order.z,z:-order.y},speed:0,stopTime:0,animSpeed:-1,state:SWIM.tread};this.installSwimClips(ped);ped.flee=0;ped.loiter=false;break;
   case 'followNodeRoute':{
    // ComputePathNodes: the target is put a unit above the ground under it first. A point on the map's floor
    // (MAP_Z_LOW_LIMIT) is looked for from above the ped instead of from under the map.
    const q=ped.actor.player.position,top=order.z>MAP_Z_LOW_LIMIT?order.z+1:q.y+PED_ORIGIN_HEIGHT+50;
    const ground=this.groundUnder(order.x,-order.y,top),target={x:order.x,y:ground===undefined?Math.max(order.z,q.y+PED_ORIGIN_HEIGHT):ground+1,z:-order.y};
    const keepNodesHeadingAway=order.keepNodesHeadingAway??true;
    const plan=this.planNodeRoute(ped,target,{keepNodesHeadingAway});
    ped.order={kind:'followNodeRoute',target,points:plan.points,nodes:plan.nodes,lastIsTarget:plan.lastIsTarget,at:plan.resumeAt,moveState:order.moveState,remaining:order.seconds,tolerance:order.tolerance??FOLLOW_NODE_TARGET_TOLERANCE,keepNodesHeadingAway,pointRadius:plan.pointRadius};
    ped.order.corner=this.routeCorner(ped,ped.order);ped.blocked=0;ped.flee=0;ped.loiter=false;
    break;
   }
   case 'followRoute':{
    const q=ped.actor.player.position,at=order.patrol?patrolRouteStart(order.points,{x:q.x,y:-q.z,z:q.y+PED_ORIGIN_HEIGHT}):0;
    ped.order={kind:'followRoute',points:order.points.map(q=>({x:q.x,y:q.z,z:-q.y})),at,mode:order.mode,traversals:0,moveState:order.moveState,anims:order.anims?.slice()};ped.flee=0;ped.loiter=false;
    break;
   }
   case 'gotoObject':ped.order={kind:'gotoPed',point:order.point,radius:order.radius,remaining:order.seconds};ped.flee=0;ped.loiter=false;break;
   case 'gotoPed':{
    const target=this.resolveScriptPed?.(order.target);if(!target)break;
    ped.order={kind:'gotoPed',target:target==='player'?undefined:target,radius:order.radius,remaining:order.seconds,offset:order.offset,follow:order.follow,sprint:order.sprint,giveUp:order.giveUp,
     footsteps:order.footsteps?new NativeFollowFootsteps():undefined};ped.flee=0;ped.loiter=false;
    break;
   }
   case 'enterCar':{
    if(!this.resolveScriptVehicle?.(order.vehicle))break;
    ped.order={kind:'enterCar',vehicle:order.vehicle,seat:order.seat,remaining:order.seconds,seek:CAR_DOOR_SEEK_SECONDS,moveState:order.moveState??6};ped.flee=0;ped.loiter=false;
    break;
   }
   case 'die':{
    // CTaskSimpleDie::StartAnim (PC 0x637520) writes health zero directly: no armour, damage event or RegisterKill.
    // A named death waits for its clip; the ordinary task uses the default front death.
    const clip=(order.name??'ko_shot_front').toLowerCase(),die=(name=clip)=>{
     if(ped.health<=0||!this.people.includes(ped))return;
     ped.health=0;ped.deadTime=0;ped.corpseHitReady=false;this.hit(ped,0,1,0,name,1000);ped.down=Infinity;ped.view.playReaction(name,Infinity);
    };
    if(!order.name||ped.view.hasReaction(clip)&&(order.file??'ped').toLowerCase()==='ped'){die();break;}
    void (this.catalog?.scriptAnimation(order.file??'ped',order.name)??Promise.resolve(undefined)).then(animation=>{
     if(this.disposed||ped.health<=0||!this.people.includes(ped))return;
     if(animation)ped.view.installReactions({[clip]:animation});
     die(animation?clip:'ko_shot_front');
    });
    break;
   }
   case 'smartFlee':{
    ped.order={kind:'smartFlee'};
    ped.flee=order.seconds===Number.POSITIVE_INFINITY?Number.MAX_SAFE_INTEGER:order.seconds;
    // The script's point is in its own coordinates; the browser's are the renderer's. A point at the very spot the ped
    // stands on leaves CTaskComplexSmartFleePoint no direction; CVector::Normalise turns that zero vector into (1, 0, 0),
    // so the ped flees east rather than standing for the whole flight.
    // A sequence can spend seconds on earlier tasks before the flight actually starts.
    const source=order.threat===undefined?undefined:this.resolveScriptPed?.(order.threat);
    const origin=source==='player'?this.sim.player.position:source?.actor.player.position;
    const q=ped.actor.player.position,from=origin?{x:origin.x,z:origin.z}:{x:order.from.x,z:-order.from.y};
    ped.fleePlayer={safe:order.safe,check:SMART_FLEE_CHECK_SECONDS,from:source==='player'?undefined:source,point:source?undefined:from};
    ped.fleeFrom=from.x===q.x&&from.z===q.z?{x:from.x-1e-3,z:from.z}:from;
    this.onFlee?.(ped,{...ped.actor.player.position});
    break;
   }
  }
 }
 /** The weapons a ped carries with their CWeapon::m_TotalAmmo. CPopulation::AddPed arms a street ped with 25001
  * rounds and CCopPed's constructor a police unit with 1000, a plain cop with a nightstick as well as the pistol;
  * a script's GIVE_WEAPON_TO_CHAR sets its own. */
 private carriedWeapons(p:Pedestrian){
  const out:{type:number;totalAmmo:number}[]=[];
  if(p.weaponType!==undefined)out.push({type:p.weaponType,totalAmmo:p.totalAmmo??0});
  if(p.weapon)out.push({type:p.weapon.info.type,totalAmmo:p.officer?1000:25001});
  if(p.officer&&p.hasNightstick!==false)out.push({type:WEAPON.nightstick,totalAmmo:1000});
  return out;
 }
 loadHeldWeapon(type:number){return this.catalog?.armedWith(type);}
 /** CPed::SetWeaponSkill (SET_CHAR_WEAPON_SKILL): the ped's weapon takes that skill's weapon.dat row. */
 setWeaponSkill(ped:Pedestrian,skill:number){
  if(ped.weaponSkill===skill)return;ped.weaponSkill=skill;
  if(ped.weaponType!==undefined)this.giveWeapon(ped,ped.weaponType,ped.totalAmmo??0);
 }
 /** CPed::GiveWeapon through a script's GIVE_WEAPON_TO_CHAR. The type and the ammo are the ped's at once,
  * because the script asks after them on its very next instruction; the held model follows when it loads. */
 giveWeapon(ped:Pedestrian,weaponType:number,ammo:number){
  ped.weaponType=weaponType;ped.totalAmmo=ammo;
  const catalog=this.catalog;if(!catalog?.armedWith)return;
  // CPed::GetWeaponSkill: a script's ped reads its m_nWeaponSkill row (POOR 0, STD 1, PRO 2).
  void catalog.armedWith(weaponType,false,ped.weaponSkill??1).then(armed=>{
   if(this.disposed||!this.people.includes(ped)||ped.weaponType!==weaponType)return;
   ped.gun?.dispose();ped.gun=undefined;
   ped.weapon=armed;ped.gunState={time:0,rounds:armed.info.clip,reload:0,active:false};
   const asset=armed.asset;
   if(asset){
    const gun=modelObject(asset.model,asset.textures);gun.root.rotation.set(0,0,0);
    gun.root.traverse(obj=>{const i=obj.userData.nativeFrame;if(i!==undefined&&asset.model.frames[i].parent<0)obj.matrix.identity();delete obj.userData.nativeFrame;});
    this.hideMuzzleFlash(gun);
    ped.view.hand()?.add(gun.root);ped.gun=gun;
   }
   this.installWeaponClips(ped.view,armed);
  }).catch(()=>{});
 }
 /** CPed's look task, which CLEAR_LOOK_AT ends: the head goes back to following the ped's own facing. */
 clearLookAt(ped:Pedestrian){ped.look=undefined;ped.lookTarget=undefined;ped.trackedLook=undefined;ped.view.setHeadLook(undefined,0);}
 /** CPedIntelligence::ClearTasks through a script's CLEAR_CHAR_TASKS: the ped drops what it was told to do and
  * goes back to the wander a street ped does unasked. */
 /** CPed::ClearWeapon on a street or script ped: it carries one weapon, which goes only if it is that one. */
 clearWeapon(ped:Pedestrian,weaponType:number){
  const held=ped.weapon?.info.type??ped.weaponType;if(held!==weaponType)return;
  ped.gun?.dispose();ped.gun=undefined;ped.weapon=undefined;ped.weaponType=undefined;ped.totalAmmo=undefined;ped.gunState=undefined;
 }
 /** CPedPlacement::FindZCoorForPed then SetPosn: the highest ground under two probes from half a unit above the
  * point (its origin height, or well above for a point on the ground), the ped's feet set on it. */
 /** CTaskComplexUseSwatRope::ControlSubTask (gta-reversed 0x65A460) on CREATE_SWAT_ROPE's rope: the ped's place is
  * CRopes::FindCoorsAlongRope at its share of the rope (swatRopePoint), which moves on 0.003 a frame; its aiming
  * rotation is set 0.05 a frame behind its heading, so it turns as it comes down, and CTaskSimpleAbseil's clip plays.
  * Within 2 above the ground under it (CPedPlacement::FindZCoorForPed) the task ends and the ped, its collision back,
  * falls the rest. AUTHORED: once the rope's 4 s are up FindCoorsAlongRope finds nothing and the task holds the ped
  * where it is; here it lets go and falls. CRope::Render's line (black at half alpha) is drawn for the rope's 4 s.
  * Answers whether the ped still hangs. */
 /** The SWAT ropes drawn (CRope::Render), each until its registration runs out. */
 private swatRopes:{line:Line;remaining:number}[]=[];
 private stepSwatRopes(dt:number){
  for(let i=this.swatRopes.length-1;i>=0;i--){const r=this.swatRopes[i];r.remaining-=dt;if(r.remaining>0)continue;
   this.scene.remove(r.line);r.line.geometry.dispose();(r.line.material as LineBasicMaterial).dispose();this.swatRopes.splice(i,1);}
 }
 private stepAbseil(p:Pedestrian,dt:number){
  const o=p.order as Extract<NonNullable<Pedestrian['order']>,{kind:'abseil'}>,state=p.actor.player;
  o.ground??=this.groundUnder(o.x,o.z,o.top+.5)??o.top-SWAT_ROPE_LENGTH;o.seconds+=dt;
  if(o.seconds===dt){
   const ground=o.ground,points=Array.from({length:SWAT_ROPE_NODES},(_,n)=>new Vector3(o.x,Math.max(ground,o.top-n*SWAT_ROPE_LENGTH/(SWAT_ROPE_NODES-1)),o.z));
   const line=new Line(new BufferGeometry().setFromPoints(points),new LineBasicMaterial({color:0,transparent:true,opacity:128/255}));
   this.scene.add(line);this.swatRopes.push({line,remaining:SWAT_ROPE_SECONDS});
  }
  const origin=state.position.y+PED_ORIGIN_HEIGHT;
  if(o.seconds>dt&&origin-2<o.ground||o.seconds>SWAT_ROPE_SECONDS){
   if(p.view.reactionName==='abseil')p.view.clearReaction();
   this.startNextOrder(p);return false;
  }
  o.share+=dt*SWAT_ROPE_SHARE_PER_SECOND;
  const feet=swatRopePoint(o.top,o.ground,o.share)-PED_ORIGIN_HEIGHT;
  state.position={x:o.x,y:feet,z:o.z};
  p.body.setTranslation({x:o.x,y:feet+.9,z:o.z},true);p.collider.setTranslation({x:o.x,y:feet+.9,z:o.z});
  state.heading-=.05*50*dt;
  if(p.view.hasReaction('abseil')&&p.view.reactionName!=='abseil')p.view.playReaction('abseil',Infinity,false,0,true);
  return true;
 }
 private placeOnGround(ped:Pedestrian,x:number,z:number,originY?:number){
  const ground=this.groundUnder(x,z,(originY??ped.actor.player.position.y+PED_ORIGIN_HEIGHT+50)+.5);
  if(ground===undefined)return;
  this.sim.forgetPlayerSweepHit(ped.collider.handle);
  const feet={x,y:ground,z};
  ped.actor.player.position={...feet};ped.actor.player.previous={...feet};
  ped.body.setTranslation({x,y:ground+.9,z},true);ped.collider.setTranslation({x,y:ground+.9,z});
 }
 /** The way a script ped walks toward `target` this frame, as a direction: straight, or round the nearest car in the
  * way by its corners (CTaskComplexWalkRoundCar, see nativeWalkRoundCar). Cars more than 10 units off are not looked at. */
 private roundCars(p:Pedestrian,target:{x:number;z:number},cars:Iterable<WorldCar>){
  return this.roundCarsFrom(p.actor.player.position,target,cars);
 }
 roundCarsFrom(q:{x:number;y:number;z:number},target:{x:number;z:number},cars:Iterable<WorldCar>,ignored?:ScriptVehicleAttackTarget){
  let aim:{x:number;z:number}=target,nearest=Infinity;
  for(const car of cars){
   if(car===ignored||car.disposed)continue;
   const c=car.car.body.translation(),d2=(c.x-q.x)**2+(c.z-q.z)**2;if(d2>100||d2>=nearest)continue;
   const footprint=this.carFootprint(car,c);if(!footprint)continue;
   const via=walkRoundCar(q,target,footprint,WALK_ROUND_PAD,(from,to)=>this.fixedBetween(from,to,q.y+.5));
   if(via){aim=via;nearest=d2;}
  }
  return {x:aim.x-q.x,z:aim.z-q.z};
 }
 private carFootprint(car:WorldCar,position=car.car.body.translation()):BoxFootprint|undefined{
  const {boundsMin:min,boundsMax:max}=car.nativeBody;
  const center=car.worldPoint({x:(min.x+max.x)/2,y:(min.y+max.y)/2,z:0}),ahead=car.worldPoint({x:0,y:1,z:0});
  const x=ahead.x-position.x,z=ahead.z-position.z,length=Math.hypot(x,z);
  if(length<1e-6)return undefined;
  return {center,forward:{x:x/length,z:z/length},halfLength:(max.y-min.y)/2,halfWidth:(max.x-min.x)/2};
 }
 carDoorRoute(car:WorldCar,from:{x:number;y:number;z:number},door:V2,route?:CarDoorRoute){
  const footprint=this.carFootprint(car);
  return footprint&&stepCarDoorRoute(from,door,footprint,route,(a,b)=>this.fixedBetween(a,b,from.y+.5));
 }
 /** Whether the world's fixed geometry lies across a line at height `y` (a ped's knees): a wall or a kerb face. */
 private fixedBetween(from:{x:number;z:number},to:{x:number;z:number},y:number){
  const dx=to.x-from.x,dz=to.z-from.z,length=Math.hypot(dx,dz);if(length<1e-3)return false;
  return !!this.sim.world.castRay(new RAPIER.Ray({x:from.x,y,z:from.z},{x:dx/length,y:0,z:dz/length}),length,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
 }
 /** CalcGoToTaskType for the route point the ped now walks to (a GO_TO_POINT leg, not the last to the target): the
  * corner there, from the point before (the ped himself for the first) to the one after (the one before, for a last
  * node short of the target). */
 private routeCorner(p:Pedestrian,o:{points:{x:number;y:number;z:number}[];at:number;lastIsTarget:boolean;moveState:number}){
  if(o.lastIsTarget&&o.at===o.points.length-1)return undefined;
  const q=p.actor.player.position,n=o.points.length,current=o.points[o.at];if(!current)return undefined;
  const previous=n===1?current:o.at>0?o.points[o.at-1]:q,next=n===1?current:o.points[o.at+1<n?o.at+1:o.at-1];
  return cornerSlowing(o.moveState,{x:previous.x,y:-previous.z},{x:current.x,y:-current.z},{x:next.x,y:-next.z});
 }
 /** CTaskComplexFollowNodeRoute::SetTarget's ComputePathNodes and ComputeRoute from where the ped stands, in the
  * renderer's terms. */
 private planNodeRoute(ped:Pedestrian,target:{x:number;y:number;z:number},options:NodeRouteOptions={}){return this.planNodeRouteFrom(ped.actor.player.position,target,options,ped.areaCode);}
 /** The same from a ped's feet (the player's, for PlayerScriptTasks). */
 planNodeRouteFrom(feet:{x:number;y:number;z:number},target:{x:number;y:number;z:number},options:NodeRouteOptions={},area=this.visibleArea?.()??0){
  const loaded=this.catalog?.areas;
  // Interior path slots follow the 64 exterior sectors.
  const areas=(area===0?loaded:undefined)??new Map<number,PathArea>();
  if(area!==0&&loaded)for(const [id,pathArea] of loaded)if(id>=64)areas.set(id,pathArea);
  const plan=planFollowNodeRoute({areas,clear:(from,to,maxHeightChange)=>this.wanderPathClear(from,to,maxHeightChange)},
   {x:feet.x,y:-feet.z,z:feet.y+PED_ORIGIN_HEIGHT},{x:target.x,y:-target.z,z:target.y},options);
  const local=area!==0&&plan.nodes.length===0?this.localPedRoute(feet,target):undefined;
  if(local)return {points:local,nodes:plan.nodes,lastIsTarget:true,resumeAt:0,pointRadius:INTERIOR_ROUTE_POINT_RADIUS};
  return {points:plan.points.map(n=>({x:n.x,y:n.z,z:-n.y})),nodes:plan.nodes,lastIsTarget:plan.lastIsTarget,resumeAt:plan.resumeAt,pointRadius:FOLLOW_NODE_POINT_RADIUS};
 }
 private readonly pedRouteObstacle=(collider:RAPIER.Collider)=>
  (collider.parent()?.isFixed()??true)||this.isScriptObjectCollider?.(collider.handle)===true;
 private localPedRoute(from:{x:number;y:number;z:number},target:{x:number;y:number;z:number},localLimit?:number){
  const to={...target,y:target.y-PED_ORIGIN_HEIGHT};
  const top=Math.max(from.y,to.y)+.3,bottom=Math.min(from.y,to.y)-.3;
  const floor=(x:number,z:number)=>this.verticalLine(x,-z,top,bottom);
  return planInteriorPedRoute({floor,clear:(a,b)=>this.interiorPathClear(a,b,floor)},from,to,localLimit)?.map(point=>({...point,y:point.y+PED_ORIGIN_HEIGHT}));
 }
 private interiorPathClear(a:{x:number;y:number;z:number},b:typeof a,floor:(x:number,z:number)=>number|undefined){
   const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,distance=Math.hypot(dx,dz);
   if(Math.abs(dy)>Math.max(.24,distance*.55))return false;
   // A ped can start against a wall. The padded probe may leave that contact in a separating direction.
   if(this.sim.world.castShape({x:a.x,y:a.y+.96,z:a.z},INTERIOR_ROUTE_ROTATION,{x:dx,y:dy,z:dz},INTERIOR_ROUTE_PROBE,0,1,false,
    RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,undefined,this.pedRouteObstacle))return false;
   const samples=Math.ceil(distance/.5);
   for(let i=1;i<samples;i++){
    const t=i/samples,height=floor(a.x+dx*t,a.z+dz*t);
    if(height===undefined||Math.abs(height-a.y-dy*t)>.24)return false;
   }
   return true;
 }
 /** The interior node sampler is unreversed. Use short grounded legs for the default walk task. */
 private interiorWanderGoal(p:Pedestrian){
  const task=p.interiorWander!,{position,heading}=p.actor.player;
  if(task.goal&&p.blocked<=.25&&Math.hypot(task.goal.x-position.x,task.goal.z-position.z)>.35)return task.goal;
  if(this.clock<task.retryAt)return undefined;
  task.goal=undefined;
  task.retryAt=this.clock+.5;
  const start=heading+(Math.random()<.5?1:-1)*Math.PI/4;
  const floor=(x:number,z:number)=>this.verticalLine(x,-z,position.y+.3,position.y-.3);
  for(const length of [2,1])for(let i=0;i<8;i++){
   const direction=start+i*Math.PI/4,x=position.x+Math.sin(direction)*length,z=position.z+Math.cos(direction)*length;
   const y=floor(x,z);
   if(y!==undefined&&this.interiorPathClear(position,{x,y,z},floor)){
    p.blocked=0;
    return task.goal={x,y,z};
   }
  }
 }
 /** CPedGeometryAnalyser::IsWanderPathClear(from, to, maxHeightChange, 4) == CLEAR, as the iOS executable runs it
  * (0x100347c24), in native Z-up points; the fixed world stands in for its buildings.
  * - The two ends may differ in height by `maxHeightChange` at most.
  * - Nothing lies across a level line at the lower end's height.
  * - Probes sit at 1, 2 and 3 units along the 3D line (min(floor(length), 4) − 1 of them; a line under 1 unit is
  *   clear at once). Water at a probe with nothing between it and the higher end's height blocks the path.
  * - There must be ground within 5 under `from`, and at each probe the ground within half a unit of the last. */
 private wanderPathClear(from:{x:number;y:number;z:number},to:{x:number;y:number;z:number},maxHeightChange:number){
  if(Math.abs(from.z-to.z)>maxHeightChange)return false;
  const low=Math.min(from.z,to.z),high=Math.max(from.z,to.z),hx=to.x-from.x,hy=to.y-from.y,level=Math.hypot(hx,hy);
  if(level>1e-3&&this.sim.world.castRay(new RAPIER.Ray({x:from.x,y:low,z:-from.y},{x:hx/level,y:0,z:-hy/level}),level,true,RAPIER.QueryFilterFlags.ONLY_FIXED))return false;
  const dz=to.z-from.z,length=Math.hypot(hx,hy,dz),samples=Math.min(Math.floor(length),4);
  if(samples===0)return true;
  const ux=hx/length,uy=hy/length,uz=dz/length;
  for(let i=1;i<samples;i++){
   const px=from.x+ux*i,py=from.y+uy*i,water=this.waterLevel?.(px,py,from.z+uz*i,false);
   if(water!==undefined&&this.verticalLine(px,py,water,high)===undefined)return false;
  }
  let ground=this.verticalLine(from.x,from.y,from.z,from.z-5);if(ground===undefined)return false;
  for(let i=1;i<samples;i++){
   const top=ground+.5,hit=this.verticalLine(from.x+ux*i,from.y+uy*i,top,top-2);
   if(hit===undefined||Math.abs(hit-top)>1)return false;
   ground=hit;
  }
  return true;
 }
 /** CWorld::ProcessVerticalLine over the fixed world, native point (x, y) from height `from` toward `to`: the first hit's
  * height, if any. */
 private verticalLine(x:number,y:number,from:number,to:number){
  const span=to-from,length=Math.abs(span);if(length<1e-6)return undefined;
  const hit=this.sim.world.castRay(new RAPIER.Ray({x,y:from,z:-y},{x:0,y:Math.sign(span),z:0}),length,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
  return hit?from+Math.sign(span)*hit.timeOfImpact:undefined;
 }
 /** SET_ANIM_GROUP_FOR_CHAR: the walkcycle's moves and their speeds on the ped. */
 setAnimGroup(ped:Pedestrian,group:string){
  const loco=this.catalog?.walkcycleLocomotion(group);if(!loco)return false;
  ped.view.setLocomotion({walk:loco.walk,run:loco.run,sprint:loco.sprint,idle:loco.idle});
  ped.walkSpeed=loco.speeds.walk;ped.runSpeed=loco.speeds.run;ped.sprintSpeed=loco.speeds.sprint;
  return true;
 }
 /** Whether a ped is still in the world. */
 hasPed(ped:Pedestrian){return this.people.includes(ped);}
 /** Loaded ped references, in population order. */
 get scanPeds():readonly Pedestrian[]{return this.people;}
 /** The living peds within `radius` of `at` (renderer coordinates), as a ped's CPedScanner collects them. */
 livingNear(at:{x:number;y:number;z:number},radius:number){
  return this.people.filter(p=>{const q=p.actor.player.position;return p.health>0&&Math.hypot(q.x-at.x,q.y-at.y,q.z-at.z)<=radius;});
 }
 /** Street peds (not a script's, the player's crew or cops) attacking the player or one of `members`: what the
  * player's group answers as a threat. */
 attackersOf(members:ReadonlySet<unknown>){return this.people.filter(p=>!p.mission&&p.health>0&&!p.follow&&!p.officer&&p.retaliate>0&&(!p.foe||members.has(p.foe)));}
 /** A clip from a script's animation block, for the player's own tasks too. */
 scriptAnimation(file:string,name:string){return this.catalog?.scriptAnimation(file,name)??Promise.resolve(undefined);}
 /** swim.ifp's strokes (CTaskSimpleSwim's ANIM_GROUP_SWIM), loaded once for the swimmers. */
 private swimClips?:Promise<(import('../assets/ifp').NativeAnimation|undefined)[]>;
 /** A swimmer's body takes the strokes as the player's does (NativeCharacter.installSwim), once they have loaded. */
 private installSwimClips(p:Pedestrian){
  this.swimClips??=Promise.all(['Swim_Tread','Swim_Breast','SWIM_crawl','Swim_Under','Swim_Glide','Swim_Dive_Under'].map(name=>this.scriptAnimation('swim',name)));
  void this.swimClips.then(clips=>{
   const [tread,breast,crawl,under,glide,dive]=clips;
   if(!tread||!breast||!crawl||!under||!glide||!dive||!this.people.includes(p)||!p.view.supportsNativeClips([tread,breast,crawl,under,glide,dive]))return;
   const track=(clip:import('../assets/ifp').NativeAnimation)=>clip.tracks.findIndex(t=>t.boneId===0&&t.translations);
   if(track(breast)<0||track(crawl)<0||track(under)<0)return;
   p.view.installSwim({tread:{clip:tread},breast:{clip:breast,track:track(breast)},crawl:{clip:crawl,track:track(crawl)},under:{clip:under,track:track(under)},glide:{clip:glide},dive:{clip:dive}});
  });
 }
 /** SET_SWIM_SPEED (iOS 0x100207d14): the swim speed (m_fAnimSpeed) of the ped's swim task, when it has one
  * (CPedIntelligence::GetTaskSwim); otherwise nothing. */
 setSwimSpeed(p:Pedestrian,speed:number){if(p.order?.kind==='swim')p.order.animSpeed=speed;}
 /** CPedPlacement::FindZCoorForPed for any point: the highest ground under two probes from half a unit above it. */
 groundUnder(x:number,z:number,top:number){
  let ground:number|undefined;
  for(const [ox,oz] of [[0,0],[.1,-.1]]){
   const hit=this.sim.world.castRay(new RAPIER.Ray({x:x+ox,y:top,z:z+oz},{x:0,y:-1,z:0}),100,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
   if(hit)ground=Math.max(ground??-Infinity,top-hit.timeOfImpact);
  }
  return ground;
 }
 /** CLEAR_CHAR_TASKS: the primary task goes, leaving the default. */
 clearTasks(ped:Pedestrian){
  clearScriptArrest(ped);
  ped.routeStop=undefined;
  // A named clip the task was running goes with it, and so does one held on its last frame.
  const order=ped.order,clip=order?.kind==='playAnim'||order?.kind==='rolling'?order.clip:order?.kind==='chat'?CHAT_CLIP:ped.heldScriptClip;
  if(clip!==undefined&&ped.view.reactionName===clip)ped.view.clearReaction();
  if(order?.kind==='sitting'&&/^seat_(down|idle|up)$/.test(ped.view.reactionName??''))ped.view.clearReaction();
  ped.heldScriptClip=undefined;ped.sequence=undefined;ped.goTo=undefined;ped.scriptWanders=false;ped.order=this.defaultOrder(ped);
 }
 /** Whether a script's own task still runs on the ped (the default stand is not one). */
 /** Whether the ped holds a task a script gave it. A dead ped holds none: CTaskComplexDie takes over its primary task,
  * and the scripted task's record is flushed (FINISHED_TASK). */
 hasScriptTask(ped:Pedestrian){return ped.health>0&&!!(ped.order&&!(ped.order.kind==='standStill'&&ped.order.isDefault)||ped.sequence||ped.goTo);}
 /** Set scripted feet in renderer axes. A new placement replaces the previous ground lookup. */
 placeScriptedPed(ped:Pedestrian,placement:ScriptPedPlacement){
  const {x,y,z,recoverFromOverlap,groundPending}=placement,state=ped.actor.player;
  this.sim.forgetPlayerSweepHit(ped.collider.handle);
  state.position={x,y,z};state.previous={x,y,z};
  ped.pendingPedPlacement=recoverFromOverlap?'origin':'feet';
  if(groundPending)ped.collisionWait={seconds:0,reground:true,groundPending};
  else if(recoverFromOverlap||ped.collisionWait?.reground||ped.collisionWait?.outsideScene)ped.collisionWait=undefined;
  const center={x,y:y+(ped.down>0?.3:.9),z};
  ped.body.setTranslation(center,true);
  ped.body.setNextKinematicTranslation(center);ped.collider.setTranslation(center);
  // CPed::Teleport resets motion even when placing the feet directly on
  // loaded ground. The old fall must not deal landing damage at the new pose.
  ped.scriptVelocity=undefined;ped.air=undefined;ped.impulse={x:0,z:0};
  ped.gait=0;state.speed=0;
 }
 /** The teleport behind WARP_CHAR_FROM_CAR_TO_COORD: the ped's tasks are flushed, the point is dropped to the
  * ground and the ped set down on it. A browser ped a script made is never in a car, so there is nothing to
  * climb out of first. */
 warpToCoord(ped:Pedestrian,position:{x:number;y:number;z:number}){
  this.clearTasks(ped);
  this.placeScriptedPed(ped,position);
  this.rejoinWander(ped);
 }
 /** CPopulation::AddPed (0x612710): a civilian (CIVMALE or CIVFEMALE) made while CHEAT_EVERYONE_ARMED or
  * CHEAT_PEDS_ATTACK_OTHER_WITH_GOLFCLUB is on takes, at random, the pistol, the bat, the shotgun, the M4 or the rocket
  * launcher, with 25001 rounds (GiveDelayedWeapon and SetCurrentWeapon). */
 private armForCheats(p:Pedestrian){
  if(p.officer)return;
  // CHEAT_SLUT_MAGNET (LoveConquersAllCheat): a prostitute takes a dildo or a vibrator, with one round.
  if(/^PROSTITUTE$/i.test(p.pedType??'')&&CHEATS.isActive('loveConquersAll')){this.giveWeapon(p,SLUT_MAGNET_WEAPONS[Math.floor(Math.random()*SLUT_MAGNET_WEAPONS.length)],1);return;}
  if(/^CIV(MALE|FEMALE)$/i.test(p.pedType??'')&&(CHEATS.isActive('everyoneArmed')||CHEATS.isActive('pedsAttackOther'))){
   this.giveWeapon(p,EVERYONE_ARMED_WEAPONS[Math.floor(Math.random()*EVERYONE_ARMED_WEAPONS.length)],25001);
  }
  // CPopulation::AddPed (Population.cpp:912-918): CHEAT_PEDS_ATTACK_OTHER_WITH_GOLFCLUB immediately sends a newly
  // spawned ped after the closest ped in range.
  if(CHEATS.isActive('pedsAttackOther')&&p.actor&&this.people){
   const q=p.actor.player.position;let closest:Pedestrian|undefined,best=1600;
   for(const o of this.people){
    if(o===p||o.health<=0||o.mission)continue;
    const d2=(o.actor.player.position.x-q.x)**2+(o.actor.player.position.z-q.z)**2;
    if(d2<best){best=d2;closest=o;}
   }
   if(closest)this.killPedOnFoot(p,closest,EVENT.acquaintancePedHate);
  }
 }
 /** CCheat::EverybodyAttacksPlayerCheat turned on (PC 0x439C70, iOS 0x1001a3358): every ped in the pool hates PLAYER1
  * and is given CEventAcquaintancePedHate(player) with TASK_COMPLEX_KILL_PED_ON_FOOT. Here the street peds take the
  * kill task; cops keep the police's own pursuit, and the player's recruits and a mission's peds their orders. Turning
  * the cheat off undoes nothing. */
 everybodyAttacksPlayer(){
  for(const p of this.people){
   if(p.health<=0)continue;
   this.setRelationship(p,ACQUAINTANCE_HATE,PED_TYPE_PLAYER1);
   if(!p.officer&&!p.follow&&!p.mission){this.killPedOnFoot(p);p.flee=0;}
  }
 }
 /** SET_CHAR_RELATIONSHIP and its clearing forms, through CAcquaintance's own routines. */
 setRelationship(ped:Acquainted,acquaintance:number,pedType:number){
  this.acquaintanceOf(ped).setAs(acquaintance,1<<pedType);
 }
 clearRelationship(ped:Acquainted,acquaintance:number,pedType:number){this.acquaintanceOf(ped).clearAs(acquaintance,1<<pedType);}
 /** CPed's m_acquaintance: CPed's constructor copies its ped type's ped.dat table, which the script's relationship
  * commands then edit. The copy is made when a command first needs it. */
 /** The acquaintance a ped holds the player in (PLAYER1): its own table once a command gave it one, else its type's
  * as ped.dat and the script's SET_RELATIONSHIP left it. */
 regardForPlayer(ped:Pedestrian){return (ped.acquaintance??this.pedTypeTable(pedTypeName(ped))).idFor(0);}
 /** CEventGroup::Add's record of what the ped received (iOS 0x100285d4c calls 0x10035ca24 with the event's type and
  * GetEventPriority): kept when its priority is above the one held; a script command's (32) never is.
  * GET_CHAR_HIGHEST_PRIORITY_EVENT reads it (iOS 0x1001fb880), and the script loop clears a mission ped's once the
  * scripts have run (0x1001cdfd0). */
 noteEvent(p:Pedestrian,type:number){
  if(type===EVENT_SCRIPT_COMMAND)return;
  const priority=RECORDED_EVENT_PRIORITY[type]??0;
  if(!p.highestEvent||priority>p.highestEvent.priority)p.highestEvent={type,priority};
 }
 clearMissionEvents(){for(const p of this.people)if(p.mission)p.highestEvent=undefined;}
 onDoorSound?:(source:Pedestrian,level:number,origin:{x:number;y:number;z:number})=>void;
 private emitDoorSound(p:Pedestrian,level:number){
  const q=p.actor.player.position;
  this.onDoorSound?.(p,level,{x:q.x,y:q.y+PED_ORIGIN_HEIGHT,z:q.z});
 }
 /** CEventSoundQuiet::AffectsPed for a quiet sound in the global group: a living ped where it
  * is heard at 30 or more (native axes). */
 hearSoundQuiet(event:import('../ped/nativeSoundEvents').SoundQuietEvent){
  if(event.source==null)return;
  const playerSource=event.source==='player';
  const source=playerSource?undefined:this.people.find(p=>p===event.source);
  const response={type:EVENT.soundQuiet,source,playerSource};
  const sourcePosition=this.currentEventPosition(response);
  for(const p of this.people){
   if(p.health<=0)continue;const q=p.actor.player.position;
   const listener={x:q.x,y:-q.z,z:q.y+PED_ORIGIN_HEIGHT},level=eventSoundLevel(event,listener);
   if(level<30)continue;
   const prior=p.disturbance;
   if(p.event?.type===EVENT.soundQuiet&&prior&&prior.sample.source===event.source){
    const a=event.position,b=prior.sample.position;
    const moved=(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2>=1;
    if(!(this.clock-prior.heardAt>=2&&moved)&&level-eventSoundLevel(prior.sample,listener)<3)continue;
   }
   this.noteEvent(p,EVENT.soundQuiet);
   if(!sourcePosition||p.down>0||p.view.inVehiclePose||!this.takesPriority(p,EVENT.soundQuiet,source))continue;
   if(this.decide(p,EVENT.soundQuiet,this.relationshipTo(p,source))!==TASK.investigateDisturbance)continue;
   const target={x:event.position.x,y:event.position.z,z:-event.position.y};
   const heading=p.actor.player.heading;
   const ahead=(target.x-q.x)*Math.sin(heading)+(target.z-q.z)*Math.cos(heading)>=Math.SQRT1_2;
   p.event=response;p.disturbance={phase:'face',remaining:50,target,source:sourcePosition,duckUntil:ahead?this.clock+5:0,sample:event,heardAt:this.clock};
   p.loiter=false;
   if(!ahead)this.startTrackedLook(p,5000,()=>target);
  }
 }
 private stepDisturbance(p:Pedestrian,dt:number):{x:number;z:number;speed:number}|undefined{
  const task=p.disturbance;if(!task)return;
  const state=p.actor.player;
  if(p.event?.type!==EVENT.soundQuiet||p.health<=0||p.down>0||p.flee>0||p.retaliate>0||p.gunReact||p.evade||p.carReact){
   p.disturbance=undefined;if(task.duckUntil&&!p.duckTimer&&p.order?.kind!=='duckFor')state.crouched=false;
   if((task.phase==='cross'&&p.view.reactionName==='roadcross')||(task.phase==='scratch'&&p.view.reactionName==='xpressscratch'))p.view.clearReaction();
   return;
  }
  if(task.duckUntil){state.crouched=this.clock<task.duckUntil;if(!state.crouched)task.duckUntil=0;}
  switch(task.phase){
   case 'face':{
    const at=task.source()??task.target;
    const turned=achieveHeadingStep(state.heading,Math.atan2(at.x-state.position.x,at.z-state.position.z),p.headingChange*3,dt);
    state.heading=turned.heading;if(turned.done)task.phase='seek';
    break;
   }
   case 'seek':{
    task.remaining-=dt;
    const x=task.target.x-state.position.x,z=task.target.z-state.position.z,live=!!task.source();
    if(task.remaining>0&&(Math.hypot(x,z)>(live ? .5 : 1.5)||Math.abs(task.target.y-state.position.y)>2))return {x,z,speed:live?p.runSpeed:p.walkSpeed};
    task.phase='cross';task.remaining=this.playRoadCross(p);break;
   }
   case 'cross':task.remaining-=dt;if(task.remaining<=0){task.phase='scratch';task.remaining=this.playScratchHead(p);}break;
   case 'scratch':task.remaining-=dt;if(task.remaining<=0){
    if(task.duckUntil)state.crouched=false;p.disturbance=undefined;
   }break;
  }
  return {x:0,z:0,speed:0};
 }
 /** AccountForPedDamageStats (iOS 0x10028a070) for one ped's damage on another: times the victim's pedstats defend
  * weakness, then for a mission ped hit by a member of its own group (short of a flamethrower or a blast) a tenth,
  * 12.5 at most. */
 private pedOnPedDamage(victim:Pedestrian,damager:Pedestrian,damage:number,weapon:number){
  const scaled=pedDamageFactor(damage,victim.defendMult);
  if(!victim.mission||weapon===WEAPON.flamethrower||weapon===WEAPON.explosion)return scaled;
  const sameGroup=victim.follow&&damager.follow||!!victim.party&&victim.party===damager.party||!!this.sameScriptGroup?.(victim,damager);
  return sameGroup?Math.min(Math.fround(scaled*Math.fround(FRIENDLY_DAMAGE_FACTOR)),FRIENDLY_DAMAGE_CAP):scaled;
 }
 /** The known player group, including script members without the street follow flag. */
 inPlayerGroup?:(source:Acquainted&{follow?:boolean})=>boolean;
 /** CPedGroups::AreInSameGroup for two of a script's peds (its groups are the mission's). */
 sameScriptGroup?:(a:object,b:object)=>boolean;
 scriptGroupFollowers?:(ped:Pedestrian|'player')=>number|undefined;
 /** CPedIntelligence::IsFriendlyWith (iOS 0x10035c58c) between the player and a ped, either way round: one respects or
  * likes the other's ped type, or they are of one type. */
 friendlyWithPlayer(ped:Acquainted){
  const type=nativePedType(pedTypeName(ped)),mine=this.playerAcquaintance;
  if(type===PED_TYPE_PLAYER1||type!==undefined&&((mine.get(ACQUAINTANCE_RESPECT)|mine.get(ACQUAINTANCE_LIKE))&(1<<type))!==0)return true;
  const theirs=ped.acquaintance??this.pedTypeTable(pedTypeName(ped));
  return ((theirs.get(ACQUAINTANCE_RESPECT)|theirs.get(ACQUAINTANCE_LIKE))&(1<<PED_TYPE_PLAYER1))!==0;
 }
 /** Whether a street gang's ped type (CGangs index) hates the player, as ped.dat and the script's relationships stand. */
 gangHatesPlayer(gang:number){const type=NATIVE_PED_TYPES[gangPedType(gang)];return !!type&&this.pedTypeTable(type).idFor(0)===ACQUAINTANCE_HATE;}
 acquaintanceOf(ped:Acquainted){
  return ped.acquaintance??=this.copyOf(this.pedTypeTable(pedTypeName(ped)));
 }
 /** CPedType::ms_apPedTypes: each ped type's CAcquaintance, from ped.dat, which SET_RELATIONSHIP and CLEAR_RELATIONSHIP
  * edit. A ped copies its type's table when it is made (here, when a command first needs its own). */
 private readonly typeTables=new Map<string,NativeAcquaintance>();
 /** The ped types a script has edited: a ped of such a type with no table of its own reads its type's. */
 private readonly editedTypes=new Set<string>();
 pedTypeTable(pedType:string|undefined){
  const key=pedType??'';let table=this.typeTables.get(key);
  if(!table){table=this.pedTypeAcquaintance(pedType);this.typeTables.set(key,table);}
  return table;
 }
 private copyOf(table:NativeAcquaintance){const copy=new NativeAcquaintance();for(let id=0;id<5;id++)copy.set(id,table.get(id));return copy;}
 /** CPedType::SetPedTypeAsAcquaintance and ClearPedTypeAsAcquaintance with GetPedFlag(other), by ePedType index. */
 setPedTypeRelationship(acquaintance:number,pedType:number,other:number,on:boolean){
  const name=NATIVE_PED_TYPES[pedType];if(name===undefined||!(other>=0&&other<32))return;
  const table=this.pedTypeTable(name);if(on)table.setAs(acquaintance,1<<other);else table.clearAs(acquaintance,1<<other);
  this.editedTypes.add(name);
 }
 /** GetPedTypeAcquaintances(id, type) & GetPedFlag(other). */
 pedTypeRelationshipSet(acquaintance:number,pedType:number,other:number){
  const name=NATIVE_PED_TYPES[pedType];if(name===undefined||!(other>=0&&other<32))return false;
  return (this.pedTypeTable(name).get(acquaintance)&(1<<other)>>>0)!==0;
 }
 /** The player's own m_acquaintance, which SET_CHAR_RELATIONSHIP on the player edits: PLAYER1's ped.dat table. */
 get playerAcquaintance(){return this.playerOwnAcquaintance??=this.pedTypeAcquaintance('PLAYER1');}
 private playerOwnAcquaintance?:NativeAcquaintance;
 private pedTypeAcquaintance(pedType:string|undefined){
  const table=new NativeAcquaintance(),lists=pedType?this.catalog?.acquaintances.get(pedType):undefined;
  if(lists)for(const [id,names] of [[ACQUAINTANCE_RESPECT,lists.respect],[ACQUAINTANCE_LIKE,lists.like],[ACQUAINTANCE_DISLIKE,lists.dislike],[ACQUAINTANCE_HATE,lists.hate]] as const){
   let mask=0;for(const name of names){const type=nativePedType(name);if(type!==undefined)mask|=1<<type;}table.set(id,mask);
  }
  return table;
 }
 /** CLEAR_LOOK_AT on the player: the look it was given ends. */
 clearPlayerLookAt(){this.playerLook=undefined;this.playerLookTarget=undefined;this.playerLookPoint=undefined;this.playerLookCorpse=false;}
 /** Whether the named animation is the reaction the ped is playing. */
 isPlayingAnim(ped:Pedestrian,animation:string){return (ped.view.reactionName??'').toLowerCase()===animation.toLowerCase();}
 /** How far through that animation the ped is, or nothing when it is playing something else. */
 animProgress(ped:Pedestrian,animation:string){return this.isPlayingAnim(ped,animation)?ped.view.reactionProgress:undefined;}
 /** Whether any ped other than `except` stands within `radius` of a native point (ARE_ANY_CHARS_NEAR_CHAR). */
 anyNear(at:{x:number;y:number;z:number},radius:number,except?:Pedestrian){
  return this.people.some(p=>{if(p===except)return false;const q=p.actor.player.position;return Math.hypot(q.x-at.x,-q.z-at.y,q.y-at.z)<radius;});
 }
 /** The named clip's total time in ms while the ped plays it. */
 animTotalTime(ped:Pedestrian,animation:string){if(!this.isPlayingAnim(ped,animation))return undefined;const name=ped.view.reactionName;return name?(ped.view.reactionDuration(name)??0)*1000:undefined;}
 /** A clip from a script's animation block, for a ped the host draws in a seat rather than on foot. */
 loadScriptAnimation(file:string,name:string){return this.catalog?.scriptAnimation(file,name)??Promise.resolve(undefined);}
 /** The combo a ped's fists swing: its fighting style's, once that style's clips are on its body, else UNARMED_1. */
 private fists(p:Pedestrian):{combo:string;clips:NpcMeleeClips}{
  const combo=fightingStyleCombo(p.fightingStyle??4),swings=MELEE_SWING_CLIPS[combo];
  if(combo!=='UNARMED'&&swings){
   const [first,second,third]=swings.attacks.map(name=>name.toLowerCase());
   if([first,second,third].every(clip=>p.view.hasReaction(clip)))return {combo,clips:[first,second,third,swings.ground.toLowerCase()]};
  }
  return {combo:'UNARMED',clips:['fighta_1','fighta_2','fighta_3','fighta_g']};
 }
 private readonly fightingStyleHits=new Map<string,readonly import('../assets/ifp').NativeAnimation[]>();
 /** GIVE_MELEE_ATTACK_TO_CHAR loads the trainer's swings and the victim's hit clips from the same block. */
 setFightingStyle(p:Pedestrian,style:number,move:number){
  giveScriptMeleeAttack(p,style,move);
  const combo=fightingStyleCombo(style),swings=MELEE_SWING_CLIPS[combo],file=swings?.file;if(!file)return;
  const load=(names:readonly string[])=>Promise.all(names.map(name=>this.loadScriptAnimation(file,name)));
  void Promise.all([load([...swings.attacks,swings.ground]),load(swings.hits)]).then(([attacks,hits])=>{
   if(this.disposed)return;
   if(hits.every(clip=>clip!==undefined))this.fightingStyleHits.set(combo,hits);
   if(p.fightingStyle===style)p.view.installReactions(Object.fromEntries(attacks.flatMap(clip=>clip?[[clip.name.toLowerCase(),clip] as const]:[])));
  });
 }
 /** SET_CHAR_ANIM_SPEED and SET_CHAR_ANIM_CURRENT_TIME: the association the ped is playing under that name, if any. */
 setAnim(ped:Pedestrian,animation:string,change:{speed?:number;progress?:number;playing?:boolean}){setCharacterAnim(ped.view,animation,change);}
 /** HIDE_CHAR_WEAPON_FOR_SCRIPTED_CUTSCENE: the held model goes out of sight, and the ped keeps the weapon. */
 hideWeapon(ped:Pedestrian,hidden:boolean){ped.weaponHidden=hidden;if(ped.gun)ped.gun.root.visible=!hidden;}
 /** One of the CPed bits a script sets by name. */
 setFlag(ped:Pedestrian,flag:keyof NonNullable<Pedestrian['flags']>,value:boolean){(ped.flags??={})[flag]=value;}
 /** A ped as CTaskSimpleClimb sees it: the native collision centre a unit above the feet and a heading whose forward
  * is (−sin, cos), as the player's (Simulation.nativePed). */
 private pedClimbState(p:Pedestrian):ClimbPedState{
  const q=p.actor.player.position;
  return {position:{x:q.x,y:-q.z,z:q.y+1},heading:p.actor.player.heading-Math.PI,moveSpeed:{x:0,y:0,z:0},isPlayer:false};
 }
 /** One frame of a script ped's CTaskSimpleClimb, the forced climb of a jump task (no pad): its CLIMB_* clip, the
  * move speed ProcessPed sets, and at the end the ped standing on top or dropping into CTaskComplexInAirAndLand. */
 private stepPedClimb(p:Pedestrian,dt:number){
  const task=p.climb!,world=this.sim.climbWorld,state=p.actor.player;
  if(!world){p.climb=undefined;return;}
  const ped=this.pedClimbState(p),timeStep=dt*50;
  task.updateAnim(dt);
  const done=task.process(ped,undefined,world,timeStep);
  const clip=task.anim?.clip;
  if(clip){
   const key=`climb:${clip}`;
   if(!p.view.hasReaction(key))void (this.catalog?.scriptAnimation('PED',clip)??Promise.resolve(undefined)).then(animation=>{if(animation&&!this.disposed)p.view.installReactions({[key]:animation});});
   else if(p.view.reactionName!==key)p.view.playReaction(key,Number.POSITIVE_INFINITY,false,task.anim!.time,clip==='CLIMB_idle');
  }
  const fall=done&&task.standing?0:ped.moveSpeed.z*timeStep;
  const feet={x:ped.position.x+ped.moveSpeed.x*timeStep,y:ped.position.z+fall-1,z:-(ped.position.y+ped.moveSpeed.y*timeStep)};
  p.body.setNextKinematicTranslation({x:feet.x,y:feet.y+.9,z:feet.z});
  state.heading=ped.heading+Math.PI;state.speed=0;p.gait=0;
  p.view.step(dt,{x:0,y:0,cameraYaw:state.heading,walk:true,sprint:false,jump:false},p.actor);
  if(!done)return;
  p.climb=undefined;
  if(p.view.reactionName?.startsWith('climb:'))p.view.clearReaction();
  // CTaskComplexJump::CreateNextSubTask after the climb: CLIMB_FINISHED_V clears bIsInTheAir, so a vault ends the jump
  // and the ped drops under its own control (only a deep drop turns into a fall); an abort is still in the air and
  // goes on through CTaskComplexInAirAndLand with the climb's validity.
  if(!task.standing&&task.heightForPos!==CLIMB.FINISHED_V)p.air={vz:ped.moveSpeed.z*50,minVz:Math.min(0,ped.moveSpeed.z*50),seconds:0,h:{x:ped.moveSpeed.x*50,z:-ped.moveSpeed.y*50},invalidClimb:task.invalid};
 }
 /** The civilian model the zone's own roster would have used, which is what CREATE_RANDOM_CHAR asks the game
  * to pick. Nothing while the roster has not streamed a model yet. */
 /** ChooseCivilianOccupation: with CWeather::Rain at 0.1 or more, no sunbather (BEACH_GUY or BEACH_GIRL) is chosen. */
 private rainSkip(){const catalog=this.catalog;return catalog&&(this.rain?.()??0)>=.1?(name:string)=>catalog.sunbather(name):undefined;}
 rosterCivilian(){
  if((this.visibleArea?.()??0)!==0)return this.catalog&&this.interiorCivilianModel(this.catalog);
  return this.chooseCivilian(this.rainSkip());
 }
 /** Explicit script creation can use the native occupation fallback without relaxing the ambient census. */
 scriptCivilianModel(){return this.rosterCivilian()??(this.catalog?.hasModel('male01')?'male01':undefined);}
 /** The street peds GET_RANDOM_CHAR_IN_ZONE's pool walk may take (CharacterCommands.cpp:1784): made by the game
  * rather than a script, alive, on foot, not fading out and in no group. */
 private scriptCandidate(p:Pedestrian){return !p.mission&&!p.officer&&p.health>0&&p.down===0&&!p.fadeOut&&!p.party&&!p.follow;}
 scriptCandidates(){return this.people.filter(this.scriptCandidate);}
 /** Check new actors in creation order, without retaining removed pedestrians
  * or preparing positions and roof queries for unrelated models. */
 visitNewStreetPeds(visit:(ped:Pedestrian,pedType:number,model:number)=>void){
  if(!this.newStreetPeds.size)return;
  for(const p of this.newStreetPeds){
   this.newStreetPeds.delete(p);
   if(!this.scriptCandidate(p))continue;
   const model=this.modelIdOf(p);
   if(model!==undefined)visit(p,nativePedType(p.pedType)??4,model);
  }
 }
 onScriptAttractorScan?:(ped:Pedestrian)=>void;
 usingScriptAttractor?:(ped:Pedestrian)=>boolean;
 mapAttractorOccupied?:(key:string)=>boolean;
 onMapAttractorNotice?:(ped:Pedestrian,effect:WorldAttractor,instant?:boolean)=>boolean;
 onMapAttractorApproachBlocked?:(ped:Pedestrian)=>void;
 private canScanScriptAttractor(p:Pedestrian,area:number){
  return p.health>0&&p.down===0&&!p.air&&!p.fadeOut&&!p.hidden&&!p.frozen&&!p.collisionWait&&!p.party&&!p.follow&&
   !p.attract&&!p.drowning&&!p.onFire&&!this.answering(p)&&(p.areaCode??area)===area&&!this.hasScriptTask(p);
 }
 private walkableScriptAttractorDistance(position:{x:number;y:number;z:number},effect:ScriptedAttractorScan,limit:number){
  const distance=scriptedAttractorDistance(position,effect,effect.queueX,effect.queueY);
  if(distance!==undefined&&distance<limit&&this.wanderPathClear(position,effect,2))return distance;
 }
 scriptAttractorScanDistance(p:Pedestrian,effect:ScriptedAttractorScan,limit:number){
  if(!this.canScanScriptAttractor(p,this.visibleArea?.()??0))return;
  const type=nativePedType(pedTypeName(p));
  if(type===undefined||effect.pedTypes.length&&!effect.pedTypes.includes(type))return;
  return this.walkableScriptAttractorDistance(this.nativeOrigin(p),effect,limit);
 }
 /** The iOS scanner nominates the closest type-matched pedestrian that can walk in along the queue direction
  * (0x1003555e8). The scanning ped has a clear approach already, so any better candidate ends the search. */
 nominateScriptAttractorPed(nominee:Pedestrian,effect:ScriptedAttractorScan,distance:number):ScriptedAttractorCandidate|undefined{
  const area=this.visibleArea?.()??0;
  let reachedNominee=false;
  for(let i=this.people.length-1;i>=0;i--){
   const p=this.people[i];
   if(p===nominee){reachedNominee=true;continue;}
   if(!this.canScanScriptAttractor(p,area))continue;
   const pedType=nativePedType(pedTypeName(p));
   if(pedType===undefined||effect.pedTypes.length&&!effect.pedTypes.includes(pedType))continue;
   const position=this.nativeOrigin(p),otherDistance=scriptedAttractorDistance(position,effect,effect.queueX,effect.queueY);
   if(otherDistance===undefined||otherDistance>distance||otherDistance===distance&&reachedNominee)continue;
   if(this.wanderPathClear(position,effect,2))return;
  }
  if(!reachedNominee)return;
  return this.scriptAttractorCandidate(nominee);
  }
  scriptAttractorCandidate(ped:Pedestrian):ScriptedAttractorCandidate|undefined{
  const pedType=nativePedType(pedTypeName(ped));if(pedType===undefined)return;
  const heading=((ped.actor.player.heading-Math.PI)*180/Math.PI%360+360)%360;
  return {pedType,model:this.modelIdOf(ped),position:this.nativeOrigin(ped),heading,health:ped.health};
 }
 acceptsScriptAttractor(p:Pedestrian){
  const task=this.decide(p,EVENT.scriptedAttractor,RELATIONSHIP.neutral);
  if(task!==undefined&&task!==TASK.useEffect)return false;
  this.noteEvent(p,EVENT.scriptedAttractor);
  return true;
 }
 /** SetCharCreatedBy(PED_MISSION) on a street ped a script took: the population manager leaves it alone until the
  * script lets go of it. */
 adoptForScript(ped:Pedestrian){ped.mission=true;ped.flee=0;ped.fleePlayer=undefined;}
 /** Whether a ped model buys drugs (peds.ide's flags, bit 0). */
 modelBuysDrugs(model:number){return this.catalog?.buysDrugs(model)??false;}
 /** The ped's peds.ide model id (CEntity::m_nModelIndex), or nothing while the catalog is not in. */
 modelIdOf(ped:Pedestrian){
  const name=this.modelNameForRef(ped.modelRef);
  return name===undefined?undefined:this.catalog?.pedModelId(name);
 }
 /** Ambient seats may use an index in the resident roster. Scripts use the model name or peds.ide ID. */
 modelNameForRef(ref:number|string){
  if(typeof ref==='string')return ref;
  const names=this.catalog?.modelNames;
  return names?.[ref%Math.max(1,names.length)];
 }
 modelIdByName(name:string){return this.catalog?.pedModelId(name);}
 /** Whether peds.ide names the id and the archive holds its model. */
 hasModelId(id:number){const c=this.catalog,name=c?.pedModelName(id);return !!name&&c!.hasModel(name);}
 /** Whether fixed ground has come in under a waiting script ped, asked twice a second. A ped put down at
  * CWorld::FindGroundZForCoord's fallback (`reground`) is set on the ground when it does. */
 private advanceVehicleEntry(p:Pedestrian,o:Extract<Pedestrian['order'],{kind:'enterCar'}>,dt:number,cars:Iterable<WorldCar>){
  const car=this.resolveScriptVehicle?.(o.vehicle);
  const q=p.actor.player.position,timedOut=o.remaining<=dt,waiting=o.waitingSeat!==undefined;
  const from=timedOut||waiting?undefined:q,target=car?.alive()?car.entity():undefined;
  const seat=target&&(!from||carDoorInRange(from,target.car.body.translation()))?
   car?.seatFor(timedOut?o.seat:o.waitingSeat??o.seat,from):undefined;
  if(!car||seat===undefined)this.startNextOrder(p);
  else{
   o.remaining-=dt;if(!waiting)o.seek-=dt;
   const door=timedOut?undefined:car.doorPoint(seat,q);
   const distance=door?Math.hypot(door.x-q.x,door.z-q.z):Infinity;
   const approachResult=waiting?'reached':door?carDoorApproach(distance,q.y+PED_ORIGIN_HEIGHT-door.y,p.actor.player.speed*dt):'missed';
   const doorBusy=()=>target instanceof WorldCar&&this.playerCarEntry?.isSeatDoorInUse(target,seat);
   // A timed warp can abort the door wait. Ordinary entry still skips the clips but must wait for the door.
   if(!timedOut&&approachResult==='reached'&&doorBusy())o.waitingSeat=seat;
   else if(timedOut||approachResult==='reached'){
    const boarding={kind:'standStill' as const,remaining:Number.POSITIVE_INFINITY,boardingVehicle:o.vehicle};
    p.order=boarding;
    queueMicrotask(()=>{
     if(this.disposed||p.order!==boarding||p.health<=0||!this.people.includes(p))return;
     if(!timedOut&&doorBusy()){o.waitingSeat=seat;p.order=o;return;}
     if(car.board(p,seat))return;
     // A different task in the same physics frame may have claimed the seat first.
     if(o.seat==='driver'||o.seat>=0)this.startNextOrder(p);else p.order=o;
    });
   }
   else if(!door||o.seek<=0||approachResult==='missed')this.startNextOrder(p);
   else{
    const route=o.doorRoute=car.routeToDoor?.(q,door,o.doorRoute);
    const point=route?.points[route.at]??door;
    const {x:dx,z:dz}=this.roundCarsFrom(q,point,cars,target);
    const walkingStraightToDoor=!route&&dx===door.x-q.x&&dz===door.z-q.z;
    const moveState=goToPointMoveState(o.moveState,distance,ENTER_CAR_SLOW_DOWN_DISTANCE);
    const approach=o.approach??={point:{x:0,y:0,z:0},moveState};
    approach.point.x=q.x+dx;approach.point.y=-q.z-dz;
    approach.point.z=walkingStraightToDoor?door.y:q.y+PED_ORIGIN_HEIGHT;approach.moveState=moveState;
    const orderSpeed=moveState>=7?p.sprintSpeed:moveState>=5?p.runSpeed:p.walkSpeed;
    return {dx,dz,walkingStraightToDoor,orderSpeed};
   }
  }
 }
 // Unloaded ground suspends walking and the door search, but a script's finite
 // boarding deadline does not require a path or a foot pose. Never warp an untimed rider.
 private waitForEntryGround(p:Pedestrian,dt:number){
  const o=p.order;
  if(o?.kind!=='enterCar'||p.health<=0||p.down>0||p.frozen||p.collisionWait?.reground||!Number.isFinite(o.remaining))return;
  if(o.remaining>dt)o.remaining-=dt;
  else this.advanceVehicleEntry(p,o,dt,[]);
 }
 private collisionArrived(p:Pedestrian,dt:number){
  const w=p.collisionWait!;w.seconds-=dt;if(w.seconds>0)return false;w.seconds=.5;
  const at=p.actor.player.position,top=w.reground?1000:at.y+2;
  // Its area's collision first (CColStore::HasCollisionLoaded): a fixed collider far under a spot not streamed in yet
  // is not the ground there.
  if(!(this.sim.collisionLoaded?.(at.x,at.z)??true))return false;
  if(!w.reground&&p.pendingPedPlacement==='origin')return true;
  const lookup=w.groundPending;
  let y:number|undefined;
  if(lookup){
   // In formation the peds can become ready on different steps, so resolve the shared point only once.
   if(lookup.height===undefined&&!(this.sim.collisionLoaded?.(lookup.x,lookup.z)??true))return false;
   y=resolveDeferredScriptGround(this.sim.world,lookup);
  }else{
   const hit=this.sim.world.castRay(new RAPIER.Ray({x:at.x,y:top,z:at.z},{x:0,y:-1,z:0}),w.reground?2000:500,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
   if(hit)y=top-hit.timeOfImpact;
  }
  // Its area's collision is in and nothing is under it: the native ped would never have waited, and falls (into water,
  // or through the map, where CWorld::RemoveFallenPeds sets a script's ped down at the nearest node). SWEET4 makes two
  // of its last Ballas under an overhang of Glen Park's COL with no floor below, and they hung there for good. One
  // put down at FindGroundZForCoord's fallback waits on.
  if(y===undefined)return !w.reground;
  // A ped made at its path node can stand with its feet a little under the surface there (AMBULAN's patients on a
  // slope or a raised verge): the game's collision spheres push it out along the surface's normal, the browser's
  // capsule only finds ground below its feet, so it is set on the surface the ray from above found.
  // Floor just under its feet already (a ped made on a couch, SWEET1B's crack den): it stands there, and the surface
  // above is furniture it overlaps, not ground it is buried under.
  // (Floor at or under the feet only: a slope a little over them is the surface it is buried under.)
  const under=!w.reground&&y>at.y?this.sim.world.castRay(new RAPIER.Ray({x:at.x,y:at.y+.25,z:at.z},{x:0,y:-1,z:0}),.75,true,RAPIER.QueryFilterFlags.ONLY_FIXED):null;
  const floor=!!under&&under.timeOfImpact>=.2;
  if(w.reground||y>at.y&&y-at.y<WAITING_PED_LIFT_LIMIT&&!floor){
   at.y=y;p.actor.player.previous={...at};
   const center=p.down>0?.3:.9;
   p.body.setTranslation({x:at.x,y:y+center,z:at.z},true);p.collider.setTranslation({x:at.x,y:y+center,z:at.z});
  }
  return true;
 }
 /** m_bIsStaticWaitingForCollision set on a script ped (DoSetPedIsWaitingForCollision): it stands where it is until its
  * area's collision is in. */
 waitForCollision(ped:Pedestrian){
  // CREATE_CHAR also sets this flag after the model arrives. Preserve its low-Z floor lookup even if
  // there is no separate deferred coordinate change.
  if(ped.collisionWait?.reground)ped.collisionWait.seconds=0;
  else ped.collisionWait={seconds:0,reground:false};
 }
 /** CWorld::ProcessLineOfSight over buildings, in native axes: the first fixed surface between two points. */
 private buildingHit=(a:NativeV3,b:NativeV3):NativeV3|undefined=>{
  const d={x:b.x-a.x,y:b.z-a.z,z:-(b.y-a.y)},l=Math.hypot(d.x,d.y,d.z);if(l<1e-6)return undefined;
  const hit=this.sim.world.castRay(new RAPIER.Ray({x:a.x,y:a.z,z:-a.y},{x:d.x/l,y:d.y/l,z:d.z/l}),l,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
  if(!hit)return undefined;const k=hit.timeOfImpact/l;return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k};
 };
 /** A ped's or the player's origin, native. */
 private nativeOrigin(who:Pedestrian|'player'){const q=who==='player'?this.sim.player.position:who.actor.player.position;return {x:q.x,y:-q.z,z:q.y+PED_ORIGIN_HEIGHT};}
 /** ComputeBuildingCollisionResponse reads the destination of the active go-to, including the one inside a vehicle
  * entry task. Pursuits and kill tasks follow their target entity. */
 private walkRoundGoal(p:Pedestrian):{point:NativeV3;target?:Pedestrian|'player';moveState:number;kill:boolean}|undefined{
  // A cop in the pursuit on foot seeks the player (CTaskComplexSeekEntity or its kill task), unless he is being arrested.
  if(p.officer&&this.law?.level&&this.activePursuitArrest(p)&&!this.law.arrested&&!p.goTo&&this.sim.player.health>0)return {point:this.nativeOrigin('player'),target:'player',moveState:6,kill:true};
  if(!p.officer&&p.retaliate>0&&!p.fight&&p.taunt===undefined&&p.flee<=0){
   const target=p.foe&&p.foe.health>0&&this.people.includes(p.foe)?p.foe:p.follow?undefined:'player';
   if(target)return {point:this.nativeOrigin(target),target,moveState:6,kill:true};
  }
  const o=p.order;
  if(o?.kind==='goToPoint')return {point:{x:o.x,y:-o.z,z:o.y??p.actor.player.position.y+PED_ORIGIN_HEIGHT},moveState:o.moveState,kill:false};
  if(o?.kind==='followNodeRoute'&&o.lastIsTarget&&o.at===o.points.length-1)
   return {point:{x:o.target.x,y:-o.target.z,z:o.target.y},moveState:o.moveState,kill:false};
  if(o?.kind==='enterCar'&&o.approach)return {...o.approach,kill:false};
  return undefined;
 }
 /** CEventObjectCollision on a live ped's go-to task. The iOS task (0x1003efc0c) plots a point route around
  * the obstructing entity, then resumes the original go-to. Check the same legs with the browser capsule. */
 private startWalkRoundObject(p:Pedestrian,order:PointOrder,collider:number,speed:number){
  const feet=p.actor.player.position,target=order.kind==='goToPoint'?order:order.points[order.at];
  if(!target)return false;
  const obstacle=this.scriptObjectWalkRoundFootprint?.(collider,feet.y+PED_ORIGIN_HEIGHT);
  if(!obstacle)return false;
  const body=this.sim.world.getRigidBody(obstacle.body);
  if(!body)return false;
  const clearOfObstacle=(candidate:RAPIER.Collider)=>candidate.parent()?.handle!==obstacle.body&&candidate.solverGroups()!==PED_SOLVER_GROUPS;
  const blocked=(from:V2,to:V2)=>!!this.sim.world.castShape({x:from.x,y:feet.y+.96,z:from.z},INTERIOR_ROUTE_ROTATION,
   {x:to.x-from.x,y:0,z:to.z-from.z},INTERIOR_ROUTE_PROBE,0,1,false,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
   undefined,this.sim.playerCollider,p.body,clearOfObstacle);
  // The original uses a nominal 0.175 radius for the outline. The wider browser capsule and its
  // controller offset must fit even when a corner is considered reached just before its centre.
  const pad=Math.max(.175,INTERIOR_ROUTE_PROBE.radius+p.controller.offset()+.05);
  const points=routeRoundObject(feet,target,obstacle.box,pad,blocked);
  if(!points)return false;
  p.walkRoundObject={order,collider,points,at:0,speed,until:this.clock+(speed<=p.walkSpeed?8:4),
   position:body.translation(),rotation:body.rotation()};
  p.blocked=0;
  return true;
 }
 private stepWalkRoundObject(p:Pedestrian,dt:number){
  const route=p.walkRoundObject!;
  const timer='remaining' in route.order?route.order:undefined;
  const expired=timer!==undefined&&timer.remaining<=dt;
  if(p.order===route.order&&!expired&&p.health>0&&p.down===0&&!p.frozen&&!p.air){
   if(route.pauseUntil===undefined){
    const collider=this.sim.world.getCollider(route.collider),body=collider?.parent();
    // ControlSubTask (iOS 0x1003eff54) breaks for a 500 ms standstill before returning to the original go-to.
    if(!collider?.isEnabled()||!body||this.clock>=route.until||p.blocked>WALK_ROUND_STILL_SECONDS||
       walkRoundObjectPoseChanged(route.position,route.rotation,body.translation(),body.rotation())){
     route.pauseUntil=this.clock+.5;
    }else{
     const feet=p.actor.player.position;
     let point=route.points[route.at];
     while(point&&(point.x-feet.x)**2+(point.z-feet.z)**2<.15**2)point=route.points[++route.at];
     if(point){
      if(timer)timer.remaining-=dt;
      return {dx:point.x-feet.x,dz:point.z-feet.z,speed:route.speed};
     }
    }
   }
   if(route.pauseUntil!==undefined&&this.clock<route.pauseUntil){
    if(timer)timer.remaining-=dt;
    return {dx:0,dz:0,speed:0};
   }
  }
  p.walkRoundObject=undefined;
  return undefined;
 }
 /** CEventBuildingCollision on a ped whose step a fixed surface ahead stopped: AffectsPed's walking-into test, then
  * ComputeBuildingCollisionResponse (reversed). A kill task walks round toward its target unless, head on, the ped can
  * see it over the wall (CPedGeometryAnalyser::CanPedTargetPed), and so does a cop seeking the player; a go-to point
  * walks round only head on (the jump over
  * a low obstacle is not taken). The building treated as an object, the climb for the player's group and the hit
  * head of a ped with neither task are not here. */
 private buildingCollision(p:Pedestrian,along:{x:number;z:number}){
  const goal=this.walkRoundGoal(p);if(!goal)return;
  const c=p.body.translation(),l=Math.hypot(along.x,along.z);if(l<1e-6)return;
  const hit=this.sim.world.castRayAndGetNormal(new RAPIER.Ray(c,{x:along.x/l,y:0,z:along.z/l}),BUILDING_PROBE_REACH,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
  if(!hit||Math.abs(hit.normal.y)>.707)return;
  const h=p.actor.player.heading,normal={x:hit.normal.x,y:-hit.normal.z,z:0},facing=buildingCollisionFacing(normal,{x:Math.sin(h),y:-Math.cos(h)});
  if(!facing.affects)return;
  if(goal.kill){
   if(facing.headOn&&goal.target){const eye=this.nativeOrigin(p),to=this.nativeOrigin(goal.target);eye.z+=.6;if(!this.buildingHit(eye,to))return;}
  }else if(!facing.headOn)return;
  const impact={x:c.x+along.x/l*hit.timeOfImpact,y:-(c.z+along.z/l*hit.timeOfImpact),z:c.y};
  // CreateFirstSubTask: a walk (or slower) scratches its head, a run or sprint hits the wall.
  const clip=goal.moveState<=4?'xpressscratch':'hit_wall',playing=p.view.hasReaction(clip);
  if(playing)p.view.playReaction(clip);
  p.walkRound={route:new WalkRoundBuildingRoute(impact,normal,facing.headOn),point:{...goal.point},target:goal.target,moveState:goal.moveState,
   phase:'first',clip:playing?clip:undefined,time:playing?p.view.reactionDuration(clip)??1:0,at:0,still:{x:c.x,z:c.z,seconds:0}};
 }
 /** CTaskComplexWalkRoundBuildingAttempt::ControlSubTask and CreateNextSubTask (reversed): the direction and pace
  * the ped takes this step, or nothing once the task is over. The route is computed an attempt a step until it has
  * points; the first sub-task gives way to following it at once (the clips abort when asked), and with none when its
  * clip ends the ped looks about for a second. Following, it gives up (hit wall) after a second without progress, and
  * a target that has moved four units from where it was ends it with a second's stand. */
 private stepWalkRound(p:Pedestrian,dt:number):{dx:number;dz:number;speed:number}|undefined{
  const w=p.walkRound!,q=p.actor.player.position;
  const end=()=>{if(w.clip&&p.view.reactionName===w.clip)p.view.clearReaction();p.walkRound=undefined;return undefined;};
  if(p.health<=0||p.down>0||p.flee>0||!this.walkRoundGoal(p))return end();
  if(w.phase!=='abort'&&w.target){
   const now=this.nativeOrigin(w.target);
   if(w.target!=='player'&&(w.target.health<=0||!this.people.includes(w.target))||Math.hypot(now.x-w.point.x,now.y-w.point.y,now.z-w.point.z)>=4){
    if(w.clip&&p.view.reactionName===w.clip)p.view.clearReaction();
    w.phase='abort';w.clip=undefined;w.time=1;
   }
  }
  const speedOf=(moveState:number)=>moveState>=7?p.sprintSpeed:moveState>=5?p.runSpeed:p.walkSpeed;
  switch(w.phase){
   case 'first':case 'look':{
    if(!w.route.routeHasPoints)w.route.compute(this.nativeOrigin(p),w.point,this.buildingHit);
    if(w.route.routeHasPoints){
     if(w.clip&&p.view.reactionName===w.clip)p.view.clearReaction();
     w.clip=undefined;w.phase='follow';w.at=0;w.still={x:q.x,z:q.z,seconds:0};
     break;
    }
    w.time-=dt;
    if(w.time<=0){w.phase='look';w.time=1;}
    return {dx:0,dz:0,speed:0};
   }
   case 'abort':{
    w.time-=dt;if(w.time<=0||w.clip&&p.view.reactionName!==w.clip)return end();
    return {dx:0,dz:0,speed:0};
   }
  }
  // Following the route, one point after another at the move state, a point within half a unit reached.
  let point=w.route.route[w.at];
  while(point&&Math.hypot(point.x-q.x,-point.y-q.z)<WALK_ROUND_POINT_RADIUS)point=w.route.route[++w.at];
  if(!point)return end();
  if(Math.hypot(q.x-w.still.x,q.z-w.still.z)>=.25)w.still={x:q.x,z:q.z,seconds:0};
  else if((w.still.seconds+=dt)>WALK_ROUND_STILL_SECONDS){
   const playing=p.view.hasReaction('hit_wall');if(playing)p.view.playReaction('hit_wall');
   w.phase='abort';w.clip=playing?'hit_wall':undefined;w.time=playing?p.view.reactionDuration('hit_wall')??1:0;
   return {dx:0,dz:0,speed:0};
  }
  return {dx:point.x-q.x,dz:-point.y-q.z,speed:speedOf(w.moveState)};
 }
 releaseScripted(ped:Pedestrian,keepTask=false){
  ped.mission=false;
  // bKeepTasksAfterCleanUp: the ped carries on with what it was doing.
  if(keepTask)return;
  // CleanUpThisPed on foot: a ped already wandering keeps it; any other primary task gives way to the wander.
  clearScriptArrest(ped);
  if(!ped.scriptWanders){ped.sequence=undefined;ped.order=undefined;ped.scriptWanders=true;ped.evacuating=false;this.rejoinWander(ped);this.chooseTarget(ped);}
 }
 /** CPopulation::RemovePed through a script's DELETE_CHAR. */
 removeScripted(ped:Pedestrian){
  const at=this.people.indexOf(ped);if(at<0)return false;
  this.remove(ped);this.people.splice(at,1);return true;
 }
 /** Whether the world still holds this ped, which a handle the streamer reclaimed no longer names. */
 holdsScripted(ped:Pedestrian){return this.people.includes(ped);}
 /** A passenger climbs out at a door point and rejoins the street. */
 /** CTaskSimpleCarJumpOut for a ped leaving a moving car: CAR_rollout_LHS or _RHS carries it on with the car's move
  * speed (m_initialVehSpeed), and it gets up from the front. Unlike a knockdown, nothing frightens it. */
 rollOut(p:Pedestrian,velocity:{x:number;z:number},clip:'car_rollout_lhs'|'car_rollout_rhs'){
  const fall=p.view.reactionDuration(clip);if(fall===undefined)return;
  const getUp=p.view.reactionDuration(getUpClip(clip))??1.37;
  p.down=fall+getUp;p.fallClip=clip;p.stuckUnderCar=false;p.impulse={x:velocity.x,z:velocity.z};
  p.view.playReaction(clip,fall);setFallenCollider(p);
 }
 /** A bike crash uses the existing fall and get-up path with the bike's launch velocity. */
 knockOffBike(p:Pedestrian,bike:Pick<WorldBike,'body'|'boundRadius'|'heading'>,clip:string,velocity:{x:number;y:number;z:number}){
  p.actor.player.heading=bike.heading();
  this.scriptFall(p,clip,500);
  p.air={vz:velocity.y,minVz:Math.min(0,velocity.y),seconds:0,h:{x:velocity.x,z:velocity.z},invalidClimb:true,fromBike:true};
  const colliders=new Set<number>();
  for(let i=0;i<bike.body.numColliders();i++)colliders.add(bike.body.collider(i).handle);
  const reach=bike.boundRadius+PED_STAND_PROBE.halfHeight+PED_STAND_PROBE.radius;
  p.knockedFromBike={body:bike.body,reachSquared:reach*reach,colliders};
 }
 async spawnPassenger(modelRef:number|string,position:{x:number;y:number;z:number},heading:number,follow:boolean,keepValue?:unknown,rollout?:{velocity:{x:number;z:number};clip:'car_rollout_lhs'|'car_rollout_rhs'},onSpawn?:(position:()=>{x:number;y:number;z:number}|undefined)=>void){
  const keep=keepValue as PassengerKeep|undefined;
  const catalog=this.catalog;if(!catalog||this.disposed)return false;
  let p:Pedestrian;
  if(typeof modelRef==='number'){
   const index=((modelRef%catalog.models.length)+catalog.models.length)%catalog.models.length;
   p=this.createPed({position,heading,source:catalog.models[index],officer:false,node:this.nearestNode(position),weapon:keep?.weapon,gang:keep?.gang,speed:catalog.modelSpeeds[index]?.walk??NATIVE_PED_WALK_SPEED,speeds:catalog.modelSpeeds[index],stats:catalog.modelStats[index],modelRef:index});
  }else{
   const release=this.holdVehiclePedInCensus({pedType:keep?.pedType??(keep?.gang===undefined?this.pedModelStats(modelRef)?.pedType:undefined),gang:keep?.gang,modelRef});
   let built:{source:import('../render/NativeCharacter').CharacterSource;speeds:{walk:number;run:number;sprint:number};stats:{attack:number;defend:number;temper?:number}};
   try{built={source:await catalog.character(modelRef),speeds:await catalog.characterSpeeds(modelRef),stats:await catalog.characterStats(modelRef)};}
   catch(error){if(!this.disposed)this.error=`Passenger pedestrian ${modelRef}: ${String(error)}`;return false;}
   finally{release();}
   if(this.disposed)return false;
   p=this.createPed({position,heading,source:built.source,officer:false,node:this.nearestNode(position),weapon:keep?.weapon,gang:keep?.gang,speed:built.speeds.walk,speeds:built.speeds,stats:built.stats,modelRef});
  }
  p.follow=follow;p.flee=0;
  if(keep)this.restoreVehiclePed(p,keep);
  if(p.health<=0){p.money=0;p.renderScorched=!!keep?.scorched;this.restoreDeadScriptPed(p);}
  else if(rollout)this.rollOut(p,rollout.velocity,rollout.clip);
  onSpawn?.(()=>p.health>0&&this.hasPed(p)?p.body.translation():undefined);
  return true;
 }
 private restoreVehiclePed(p:Pedestrian,keep:PassengerKeep){
   p.health=keep.health;p.armour=keep.armour;if(keep.id!==undefined){p.id=keep.id;this.nextId=Math.max(this.nextId,p.id+1);}if(keep.gangClips&&this.catalog)p.view.installReactions(this.catalog.gangClips,true);if(p.follow)p.followSlot=keep.slot;
   p.gang=keep.gang;
   p.defendMult=keep.defendMult??p.defendMult;p.noCriticalHits=keep.noCriticalHits;p.neverTargeted=keep.neverTargeted;if(keep.pedType!==undefined)p.pedType=keep.pedType;
   p.proofs=keep.proofs&&{...keep.proofs};p.onlyDamagedByPlayer=keep.onlyDamagedByPlayer;p.bulletProofVest=keep.bulletProofVest;
   if(keep.canBeShotInVehicle!==undefined)this.setFlag(p,'canBeShotInVehicle',keep.canBeShotInVehicle);
 }
 private allowed(n:PathNode){return n.kind==='pedestrian'&&!n.water&&!n.switchedOff&&!n.dontWander&&n.linkCount>0;}
 /** SmartFleePoint hands a direction to WanderFlee. FindNextNodeWandering is unreversed;
  * the browser follows the ped path network from the current node along
  * the link heading most directly away from the threat, and runs straight away when no link leads away or the network
  * is out of reach. */
 private fleeNode(p:Pedestrian,ax:number,az:number,path:FleePath=p){
  let target=path.target;if(!target)return undefined;
  const q=p.actor.player.position,al=Math.hypot(ax,az)||1,ux=ax/al,uz=az/al;
  const at=(n:PathNode)=>({x:n.position[0],z:-n.position[1]});
  let t=at(target),tx=t.x-q.x,tz=t.z-q.z,td=Math.hypot(tx,tz);
  if(td>20)return undefined;
  // Heading toward the threat along the current link: turn back to the node behind when that leads away.
  if((tx*ux+tz*uz)/(td||1)<-.2&&path.previousNode){
   const back=path.previousNode,b=at(back),bx=b.x-q.x,bz=b.z-q.z;
   if(bx*ux+bz*uz>0){path.previousNode=target;path.target=target=back;t=b;tx=bx;tz=bz;td=Math.hypot(bx,bz);}
  }
  if(td<.8||p.blocked>1||(tx*ux+tz*uz)/(td||1)<-.2){
   const a=this.catalog?.areas.get(target.address.area);if(!a)return undefined;
   const from=target;let best:PathNode|undefined,score=0;
   for(const ref of a.links.slice(from.baseLink,from.baseLink+from.linkCount)){
    const n=this.catalog?.areas.get(ref.area)?.nodes[ref.node];if(!n||!this.allowed(n))continue;
    const c=at(n),vx=c.x-t.x,vz=c.z-t.z,l=Math.hypot(vx,vz)||1,d=(vx*ux+vz*uz)/l;
    if(d>score){score=d;best=n;}
   }
   if(!best)return undefined;
   path.previousNode=from;path.target=best;p.blocked=0;t=at(best);
  }
  return t;
 }
 /** CTaskComplexWander::ScanForBlockedNode (0x671EF0, reversed): within 3 of its point beside the next node, the ped
  * re-routes when the closest ped's, then the closest vehicle's, collision bounding radius plus 1 covers that point. A
  * ped's is CTempColModels::ms_colModelPed1's bounding sphere, radius 1. */
 private wanderNodeBlocked(p:Pedestrian,to:{x:number;z:number}){
  const q=p.actor.player.position;if((to.x-q.x)**2+(to.z-q.z)**2>9)return false;
  const nearest=p.pedScanner?.entities[0];
  if(nearest){const o=nearest==='player'?this.sim.player.position:nearest.actor.player.position;if((o.x-to.x)**2+(o.z-to.z)**2<(PED_BOUND_RADIUS+1)**2)return true;}
  const closest=p.vehicleScanner?.entities[0];if(!closest||closest.disposed)return false;
  const assets='assets' in closest?closest.assets:closest.asset,radius=assets?.collision?.bounds.radius;
  if(radius===undefined)return false;
  const t=closest.car.body.translation(),r=radius+1;
  return (t.x-to.x)**2+(t.z-to.z)**2<r*r;
 }
 private startPartnerChat(ped:Pedestrian,partner:Pedestrian|undefined,lead:boolean,ambient?:true){
  const own={kind:'chat' as const,partner,task:createPartnerChat(lead),ambient};
  ped.order=own;ped.flee=0;ped.loiter=false;
  if(!ped.view.hasReaction(CHAT_CLIP))void this.catalog?.scriptAnimation('PED','IDLE_chat').then(animation=>{
   if(animation&&!this.disposed&&ped.order===own)ped.view.installReactions({[CHAT_CLIP]:animation});
  });
 }
 private calmWanderer(p:Pedestrian){
  return !p.officer&&!p.follow&&!p.party&&!p.attract&&p.health>0&&p.down===0&&p.flee<=0&&p.retaliate<=0&&p.stagger<=0
   &&!p.drowning&&!p.onFire&&!p.fight&&!p.gunReact&&!p.evade&&!p.carReact&&!p.investigate&&!p.disturbance&&!p.rage&&!p.chat&&!p.collisionWait&&p.duckTimer===undefined&&!p.turnToFace
   &&!p.air&&p.landing===undefined&&!p.frozen&&!p.walkRound&&!p.walkRoundObject;
 }
 private activeWanderer(p:Pedestrian){
  return !!p.target&&!p.order&&!p.loiter&&!p.crossing&&p.scratch<=0&&this.calmWanderer(p);
 }
 private wanderSightClear(from:RAPIER.Vector3,to:RAPIER.Vector3,distance:number){
  return !this.sim.world.castRay(new RAPIER.Ray(from,{x:(to.x-from.x)/distance,y:(to.y-from.y)/distance,z:(to.z-from.z)/distance}),
   distance,true,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,undefined,this.wanderSightObstacle??this.pedRouteObstacle);
 }
 private holdWanderScan(observer:Pedestrian,ped:Pedestrian){
  // The inherited prostitute scan uses its own virtual GetWanderType when setting the delay.
  const wanderType=(actor:Pedestrian)=>/^(COP|MEDIC|CRIMINAL|PROSTITUTE)$/i.exec(pedTypeName(actor)??'')?.[0].toUpperCase()??'STANDARD';
  if(wanderType(observer)===wanderType(ped))ped.standardScanAt=this.elapsed+100;
 }
 private wanderChatType(p:Pedestrian){
  const {pedType,officer,gang}=pedTypeInfo(p),type=nativePedType(pedType);
  if(type===undefined||type<2||officer||gang!==undefined||p.gang!==undefined||pedType?.toUpperCase()==='CRIMINAL')return undefined;
  return type;
 }
 private noticeChatPartner(p:Pedestrian){
  if(!this.onPavement||!p.actor.player.grounded||p.evacuating||
   this.riotsHere?.()||this.populationStreamingBusy())return false;
  const speed=this.playerVehicleVelocity?.();
  if(speed&&speed.x**2+speed.y**2+speed.z**2>100)return false;
  const {position:q,heading}=p.actor.player;
  if(!this.onPavement(q,p.collider))return false;
  const type=this.wanderChatType(p);
  if(type===undefined)return false;
  const friendlyMask=(ped:Pedestrian)=>{const a=ped.acquaintance??this.pedTypeTable(pedTypeName(ped));return a.get(ACQUAINTANCE_RESPECT)|a.get(ACQUAINTANCE_LIKE);};
  const from={...q,y:q.y+PED_ORIGIN_HEIGHT};
  for(const partner of p.pedScanner?.entities??[]){
   if(!partner||partner==='player'||partner.admiredVehicle||
    !this.activeWanderer(partner)||!partner.actor.player.grounded)continue;
   const other=this.wanderChatType(partner);
   if(other===undefined||type!==other&&!(friendlyMask(p)&(1<<other))&&!(friendlyMask(partner)&(1<<type)))continue;
   const {position:t,heading:yaw}=partner.actor.player,x=t.x-q.x,z=t.z-q.z,d=Math.hypot(x,t.y-q.y,z);
   if(d>=10||x*Math.sin(heading)+z*Math.cos(heading)<=0||x*Math.sin(yaw)+z*Math.cos(yaw)>=0)continue;
   if(!this.onPavement(t,partner.collider)||!this.wanderSightClear(from,{...t,y:t.y+PED_ORIGIN_HEIGHT},d))continue;
   this.startPartnerChat(p,partner,true,true);this.startPartnerChat(partner,p,false,true);
   this.noteEvent(p,EVENT.chatPartner);this.noteEvent(partner,EVENT.chatPartner);
   this.holdWanderScan(p,p);this.holdWanderScan(p,partner);
   return true;
  }
  return false;
 }
 private noticeWanderGroup(p:Pedestrian){
  if(!p.target||p.party||this.scriptGroupFollowers?.(p)!==undefined||playerGroupMember(this,p))return false;
  const target=this.wanderPoint(p),y=p.target.position[2]+1;
  const q=p.actor.player.position,ax=q.x-target.x,ay=q.y+PED_ORIGIN_HEIGHT-y,az=q.z-target.z;
  for(const candidate of p.pedScanner?.entities??[]){
   if(!candidate)continue;
   const state=candidate==='player'?this.sim.player:candidate.actor.player,t=state.position;
   const x=t.x-target.x,dy=t.y+PED_ORIGIN_HEIGHT-y,z=t.z-target.z;
   if(x*ax+dy*ay+z*az<=0||x*x+dy*dy+z*z>=25)continue;
   const scripted=this.scriptGroupFollowers?.(candidate)??0;
   const playerGroup=candidate==='player'||playerGroupMember(this,candidate);
   const groupWithFollowers=scripted>0||candidate!=='player'&&(candidate.party?.members.length??0)>1||
    playerGroup&&(!!this.playerCarEntry?.recruitedPassengers().length||this.people.some(other=>other.health>0&&playerGroupMember(this,other)));
   if(!groupWithFollowers)continue;
   this.holdWanderScan(p,p);
   const source=candidate==='player'?undefined:candidate;
   if(!(p.onFire>0)&&(source?.health??state.health)>0&&this.takesPriority(p,EVENT.acquaintancePedDislike,source)){
    this.noteEvent(p,EVENT.acquaintancePedDislike);p.event={type:EVENT.acquaintancePedDislike,source};
    // Despite the response name SMART_FLEE_ENTITY_WALKING, this constructor uses the default sprint gait.
    if(source)this.startTrackedPedFlee(p,source,60);
    else this.startTrackedPlayerFlee(p,60);
   }
   return true;
  }
  return false;
 }
 /** CTaskComplexWanderStandard::ScanForStuff runs these in priority order. */
 private scanStandardWander(p:Pedestrian){
  p.standardScanAt??=this.elapsed+.05;
  if(this.elapsed<p.standardScanAt)return;
  p.standardScanAt=this.elapsed+.05;
  if(this.noticeWanderGroup(p)||this.noticeChatPartner(p))return;
  const {position:q,heading}=p.actor.player,from={x:q.x,y:q.y+PED_ORIGIN_HEIGHT,z:q.z};
  for(const vehicle of p.vehicleScanner?.entities??[]){
   if(!vehicle||vehicle.disposed||vehicle.health<=500)continue;
   const value=('assets' in vehicle?vehicle.assets:vehicle.asset).handling.values.monetaryValue;
   if(value<=40000)continue;
   const t=vehicle.car.body.translation(),x=t.x-from.x,y=t.y-from.y,z=t.z-from.z,d=Math.hypot(x,y,z);
   if(d>=5||x*Math.sin(heading)+z*Math.cos(heading)<=0)continue;
   if(!this.wanderSightClear(from,t,d))continue;
   // The priority-three car look can replace an ordinary glance without dropping the IK blend.
   const look=startLookAt(this.clock*1000,5000);
   look.blend=p.look?.blend??0;
   p.look=look;p.lookTarget=undefined;p.lookAt=undefined;p.lookAtAttractor=false;
   p.admiredVehicle={vehicle,until:this.elapsed+5,look};
   this.noteEvent(p,EVENT.sexyVehicle);
   this.holdWanderScan(p,p);
   return;
  }
 }
 /** CTrafficLights::LightForPeds on the shared light timer. */
 private lightForPeds(){return nativeTrafficLights(Math.floor(this.lightClock?.()??this.elapsed*1000)>>>0).pedestrians;}
 /** CTaskComplexWander starting a road crossing: CPathFind::TestCrossesRoad and TestForPedTrafficLight (reversed) read
  * the link's intersection flags (bit 0 road cross, bit 1 pedestrian light). The ped first turns to the heading of its
  * point at the next node (ComputeTargetHeading). CreateNextSubTask checks the light before the road-crossing flag. */
 private startCrossing(p:Pedestrian){
  const from=p.previousNode,to=p.target,areas=this.catalog?.areas,a=from&&areas?.get(from.address.area);
  if(!from||!to||!a||!areas?.has(to.address.area))return;
  for(let i=0;i<from.linkCount;i++){
   const ref=a.links[from.baseLink+i];if(ref.area!==to.address.area||ref.node!==to.address.node)continue;
   const bits=a.intersections[from.baseLink+i]??0;
   if(bits&3){const w=this.wanderPoint(p),q=p.actor.player.position;p.crossing={heading:Math.atan2(w.x-q.x,w.z-q.z),lights:!!(bits&2),phase:'heading',time:0,standFor:0};}
   return;
  }
 }
 /** The ped's group ROADCROSS clip (animgrp.dat's fifth), installed on first use. */
 private playRoadCross(p:Pedestrian){
  const c=this.catalog;if(!c)return 0;
  const name=typeof p.modelRef==='string'?p.modelRef:c.modelNames[p.modelRef%Math.max(1,c.modelNames.length)],clipName=(name&&c.walkcycles.get(c.animGroupOf(name))?.roadcross)??'roadcross',clip=c.animations[clipName];
  if(!clip)return 0;
  if(!p.view.hasReaction('roadcross'))p.view.installReactions({roadcross:clip});
  p.view.playReaction('roadcross');return p.view.reactionDuration('roadcross')??clip.duration;
 }
 /** One frame of the crossing tasks; returns 0 while the ped waits, undefined once it may cross.
  * - CTaskSimpleAchieveHeading(heading, 0.5, 0.2): half the heading change rate until within 0.2 rad.
  * - Without a light: ROADCROSS once (CTaskSimpleRunAnim, blend 4), then cross.
  * - With one, CTaskComplexObserveTrafficLights: ROADCROSS, then CTaskSimpleStandStill for 3 to 5 s, repeated while
  *   LightForPeds is not green. Green ends a stand at once and a look when it finishes. */
 private stepCrossing(p:Pedestrian,dt:number){
  const c=p.crossing!,state=p.actor.player;
  if(p.health<=0||p.down>0||p.flee>0||p.retaliate>0||p.gunReact||p.evade||p.carReact||p.stagger>0){
   this.cancelCrossing(p);return undefined;
  }
  if(c.phase==='heading'){
   let delta=c.heading-state.heading;delta=Math.atan2(Math.sin(delta),Math.cos(delta));
    if(Math.abs(delta)<.2){c.phase='anim';c.time=0;c.standFor=this.playRoadCross(p);}
    else{
     const turn=p.headingChange*Math.PI/180*.5*50*dt;state.heading+=Math.max(-turn,Math.min(turn,delta));
    }
   return 0;
  }
  c.time+=dt;
  if(c.phase==='reversePause'||c.phase==='reverseAnim'||c.phase==='reverseScratch'){
   if(c.time<c.standFor)return 0;
   c.time=0;
   if(c.phase==='reversePause'){c.phase='reverseAnim';c.standFor=this.playRoadCross(p);return 0;}
   if(c.phase==='reverseAnim'){c.phase='reverseScratch';c.standFor=this.playScratchHead(p);return 0;}
   p.crossing=undefined;return undefined;
  }
  const green=c.lights&&this.lightForPeds()===TRAFFIC_LIGHT.green;
  if(c.phase==='anim'){
   if(c.time<c.standFor)return 0;
   if(!c.lights||green){p.crossing=undefined;return undefined;}
   c.phase='stand';c.time=0;c.standFor=(3000+Math.floor(Math.random()*2000))/1000;return 0;
  }
  if(green){p.crossing=undefined;return undefined;}
  if(c.time>=c.standFor){c.phase='anim';c.time=0;c.standFor=this.playRoadCross(p);}
  return 0;
 }
 private cancelCrossing(p:Pedestrian){
  const scratch=p.crossing?.phase==='reverseScratch'&&p.view.reactionName==='xpressscratch';
  p.crossing=undefined;
  if(scratch||p.view.reactionName==='roadcross')p.view.clearReaction();
 }
 /** One frame of the melee kill task's water sequence: CTaskComplexTurnToFaceEntityOrCoord, then CTaskSimpleShakeFist
  * (FUCKU, blend 4), then CTaskSimpleStandStill(2000), repeated. */
 private stepShoreTaunt(p:Pedestrian,dx:number,dz:number,dt:number){
  const state=p.actor.player;let delta=Math.atan2(dx,dz)-state.heading;delta=Math.atan2(Math.sin(delta),Math.cos(delta));
  const turn=p.headingChange*Math.PI/180*50*dt;state.heading+=Math.max(-turn,Math.min(turn,delta));
  if(p.taunt===undefined){if(Math.abs(delta)>.2)return;p.taunt=0;}
  p.taunt-=dt;
  if(p.taunt<=0&&Math.abs(delta)<=.2){const shake=p.view.hasReaction('fucku')?p.view.reactionDuration('fucku')??1:1;if(p.view.hasReaction('fucku'))p.view.playReaction('fucku');p.taunt=shake+2;}
 }
 /** The ped's point beside its target node (TakeWidthIntoAccountForWandering), in browser x and z. */
 private wanderPoint(p:Pedestrian){
  const node=p.target;if(!node)return p.actor.player.position;
  const offset=wanderTargetOffset(node.width,p.seed);
  return {x:node.position[0]+offset.x,z:-(node.position[1]+offset.y)};
 }
 /** CEventAttractor::AffectsPed (0x4AF4B0) for a wandering civilian passing a 2dfx attractor: it rolls under the effect's
  * ped-existing probability or ignores it; then under the second byte it only turns its head to it for 2 to 4 s, and
  * otherwise, when its decision maker answers with the effect, uses it, registering in the queue and walking to its slot. A shelter draws only while it rains. Which
  * attractors are near is CAttractorScanner's business, unreversed: eligible effects within ATTRACTOR_SCAN_RANGE
  * are reconsidered on subsequent scans. */
 private noticeAttractor(p:Pedestrian){
  const q=p.actor.player.position,near=this.attractorsNear?.(q.x,-q.z,ATTRACTOR_SCAN_RANGE);if(!near)return;
  for(const a of near){
   if(!isEnabledAttractor(a))continue;
   const trigger=a.type===PED_ATTRACTOR.triggerScript;
   if(trigger){
    if(!a.scriptName||!this.onMapAttractorNotice)continue;
    if(p.officer&&(this.law?.level||!attractorAllowsModel(a.scriptName,this.modelNameForRef(p.modelRef)??'','COP')))continue;
   }else if(p.officer||!ATTRACTOR_TYPES.has(a.type))continue;
   // The scanner is unreversed; use one spatial range for nearby effects, including in stacked interiors.
   if(Math.hypot(a.position[0]-q.x,-a.position[1]-q.z,a.position[2]-q.y-PED_ORIGIN_HEIGHT)>ATTRACTOR_SCAN_RANGE)continue;
   if(a.type===PED_ATTRACTOR.shelter&&(this.rain?.()??0)<.2)continue;
   const existingQueue=this.attractorQueues.get(a.key);
   if(existingQueue&&!matchesAttractorOwner(existingQueue,a))continue;
   const existing=a.probability,look=a.lookProbability??0;
   if(Math.random()*100>=existing)continue;
   if(Math.random()*100<look){
    if(!p.look){p.lookAt={x:a.position[0],y:a.position[2],z:-a.position[1]};p.lookAtAttractor=true;p.look=startLookAt(this.clock*1000,2000+Math.random()*2000);}
    continue;
   }
   // The event (made with no task of its own) then goes to the decision maker: street peds use the effect or let it be
   // (their row 27, source neutral), cops always would, and gang members and tough peds have no row, so never do.
   // ComputeAttractorResponse builds CTaskComplexUseEffect only for that answer. Without the files the ped uses it.
   const task=this.decide(p,EVENT.attractor,RELATIONSHIP.neutral);
   if(task!==undefined&&task!==TASK.useEffect)continue;
   if(trigger){
    if(this.onMapAttractorNotice?.(p,a))return;
    continue;
   }
   const queue=existingQueue??new AttractorQueue(a),slot=queue.register(p.id);
   if(slot<0)continue;
   this.attractorQueues.set(a.key,queue);
   const pos=queue.slotPosition(slot);
   p.attract={key:a.key,type:a.type,phase:'go',goal:{x:pos[0],z:-pos[1]},time:0,until:Infinity,heading:queue.slotHeading(slot),slot,startAt:0};
   return;
  }
 }
 /** CTaskComplexAvoidOtherPedWhileWandering for a wanderer (its target does not move, so the task quits when its first
  * 200 ms timer runs out or the detour point is reached, and the wander takes over again). The avoid sphere starts
  * at 1.05 around the blocker, then grows over overlapping scanner entries outside the walker's group. Native quits
  * include 3 units in height and 2.5 (+1 squared) in range; a stall produces a 0.5–2.5 s stand. What starts it
  * (CEventPotentialWalkIntoPed) and the route round the sphere (CPedGeometryAnalyser::ComputeRouteRoundSphere) are
  * unreversed: a ped closer than 2.5 ahead on the walking line starts it, and the detour is the point past the
  * sphere on the side the walker already leans to. Returns the direction to walk, a zero vector to stand, or undefined. */
 private avoidOtherPeds(p:Pedestrian,dt:number,dir:{x:number;z:number},target:{x:number;z:number}):{x:number;z:number}|undefined{
  const q=p.actor.player.position;
  let retry:Pedestrian|undefined;
  if(p.avoid){
   const a=p.avoid;
   if(!this.people.includes(a.ped)){p.avoid=undefined;return undefined;}
   if(a.stand>0){
    a.stand-=dt;
    if(a.stand>0)return {x:0,z:0};
    retry=a.ped;p.avoid=undefined;
   }else{
    // The native static counter also requires recent contact, which is not modelled here.
    if((p.stuck?.seconds??0)>WANDER_STUCK_SECONDS){a.stand=Math.floor(500+Math.random()*2000)/1000;p.stuck=undefined;return {x:0,z:0};}
    a.time+=dt;
    const o=a.ped.actor.player.position,d2=(o.x-q.x)**2+(o.z-q.z)**2;
    const dx=a.detour.x-q.x,dz=a.detour.z-q.z;
    if(Math.abs(o.y-q.y)>=3||d2>=2.5**2+1||a.time>=.2||dx*dx+dz*dz<.25){p.avoid=undefined;return undefined;}
    return {x:dx,z:dz};
   }
  }
  const len=Math.hypot(dir.x,dir.z);if(!len)return undefined;
  const ux=dir.x/len,uz=dir.z/len;
  const recruited=playerGroupMember(this,p);
  const sameGroup=(o:Pedestrian)=>!!p.party&&o.party===p.party||recruited&&playerGroupMember(this,o)||!!this.sameScriptGroup?.(p,o);
  let blocker=retry,nearest=2.5;
  for(const o of retry?[]:this.people){
   if(o===p||o.health<=0||sameGroup(o))continue;
   const r=o.actor.player.position,rx=r.x-q.x,rz=r.z-q.z,along=rx*ux+rz*uz;
   if(along<=0||along>=nearest||Math.abs(r.y-q.y)>=3)continue;
   if(Math.abs(rx*uz-rz*ux)<1.05+.35){nearest=along;blocker=o;}
  }
  if(!blocker)return undefined;
  // CEventPotentialWalkIntoPed goes to the decision maker (event 13): TASK_COMPLEX_AVOID_OTHER_PED_WHILE_WANDERING, or
  // no response (R_Tough's neutral column is half and half). The draw is made once for each ped met.
  if(!retry){
   if(p.walkIntoDecision?.ped!==blocker){const task=this.decide(p,EVENT.potentialWalkIntoPed,this.relationshipTo(p,blocker));p.walkIntoDecision={ped:blocker,avoid:task===undefined||task===TASK_AVOID_OTHER_PED_WHILE_WANDERING};}
   if(!p.walkIntoDecision.avoid)return undefined;
  }
  // ComputeAvoidSphere uses 3D overlaps, but ComputeSphere measures the cluster's new radius on the ground plane.
  const points=(p.pedScanner?.entities??[]).flatMap(o=>o==='player'
   ?recruited?[]:[this.sim.player.position]
   :!o||o===p||o===blocker||sameGroup(o)?[]:[o.actor.player.position]);
  const members=[blocker.actor.player.position];let centre={...members[0]},radius=1.05;
  for(let grew=true;grew;){
   grew=false;
   const limit=(radius+1.05)**2;
   for(let i=0;i<points.length;i++){
    const r=points[i];
    if((r.x-centre.x)**2+(r.y-centre.y)**2+(r.z-centre.z)**2<limit){members.push(r);points.splice(i--,1);grew=true;}
   }
   if(grew){
    const sum=members.reduce((t,m)=>({x:t.x+m.x,y:t.y+m.y,z:t.z+m.z}),{x:0,y:0,z:0});
    centre={x:sum.x/members.length,y:sum.y/members.length,z:sum.z/members.length};
    radius=Math.max(...members.map(m=>Math.hypot(m.x-centre.x,m.z-centre.z)));
   }
  }
  // The side the walker already leans to (its offset from the sphere's centre across the walking line), or its target's.
  const across=(q.x-centre.x)*uz-(q.z-centre.z)*ux,targetAcross=(target.x-centre.x)*uz-(target.z-centre.z)*ux;
  const side=Math.sign(across||targetAcross||1),clear=radius+1.05;
  const detour={x:centre.x+uz*side*clear+ux*.5,z:centre.z-ux*side*clear+uz*.5};
  p.avoid={ped:blocker,detour,time:0,stand:0};
  return {x:detour.x-q.x,z:detour.z-q.z};
 }
 /** CTaskSimpleGoToPoint::ProcessPed's arrival: within the 0.5 radius on the same level (under 2 in height from the
  * ped's origin, a unit above its feet), or its next step's predicted position has already passed the point. */
 private wanderArrived(p:Pedestrian,to:{x:number;z:number},dt:number){
  const node=p.target;if(!node)return false;
  const state=p.actor.player,q=state.position,dx=to.x-q.x,dz=to.z-q.z,move=state.speed*dt;
  const nx=q.x+Math.sin(state.heading)*move,nz=q.z+Math.cos(state.heading)*move;
  if(dx*(to.x-nx)+dz*(to.z-nz)<=0)return true;
  return Math.hypot(dx,dz)<WANDER_TARGET_RADIUS&&Math.abs(q.y+1-node.position[2])<2;
 }
 /** CTaskComplexWander::ControlSubTask: a walker pressed against something for 30 frames without moving a quarter
  * unit (m_AnotherStaticCounter) scratches its head, then CreateNextSubTask turns the wander an eighth and takes the
  * link from its next node closest to that (UpdatePathNodes). */
 private playScratchHead(p:Pedestrian){
  if(p.view.hasReaction('xpressscratch'))p.view.playReaction('xpressscratch');
  return p.view.reactionDuration('xpressscratch')??1;
 }
 private scratchHead(p:Pedestrian){
  p.blocked=0;p.stuck=undefined;p.allNodesBlocked=false;p.scratch=this.playScratchHead(p);
  const node=p.target,a=node&&this.catalog?.areas.get(node.address.area);if(!node||!a)return;
  const at=node.position,options=a.links.slice(node.baseLink,node.baseLink+node.linkCount).map(ref=>this.catalog?.areas.get(ref.area)?.nodes[ref.node]).filter((n):n is PathNode=>!!n&&this.allowed(n));
  const next=findNextNodeWandering(options.map(n=>({node:n,x:n.position[0]-at[0],y:n.position[1]-at[1],back:n===p.previousNode})),(p.wanderDir+1)%8);
  if(next){p.previousNode=p.target;p.target=next.node;p.wanderDir=next.dir;}
 }
 /** The wander's next node on reaching `p.target` (see ped/nativeWander). */
 /** `reroute`: ScanForBlockedNodes' UpdatePathNodes, which keeps the wander's direction (no UpdateDir draw). */
 private chooseTarget(p:Pedestrian,reroute=false){
  const node=p.target,a=node&&this.catalog?.areas.get(node.address.area);if(!node||!a)return;
  const at=node.position,options=a.links.slice(node.baseLink,node.baseLink+node.linkCount).map(ref=>this.catalog?.areas.get(ref.area)?.nodes[ref.node]).filter((n):n is PathNode=>!!n&&this.allowed(n));
  const links=options.map(n=>({node:n,x:n.position[0]-at[0],y:n.position[1]-at[1],back:n===p.previousNode}));
  const step=reroute?findNextNodeWandering(links,p.wanderDir):wanderStep(p.wanderDir,node.linkCount,this.frame,p.seed,links);
  if(step){p.previousNode=p.target;p.target=step.node;p.wanderDir=step.dir;}
 }
  /** Crew share the player's attackers (gang backup); homie-on-player violence never recruits the crew.
   * CPlayerPed::MakeGroupRespondToPlayerTakingDamage sends the whole group, however far each member is. */
  private defendPlayer(attacker:Pedestrian){
   if(attacker.follow)return;
   // CPlayerPed::MakeGroupRespondToPlayerTakingDamage returns while m_bMembersEnterLeadersVehicle is off, which
   // TellGroupToStartFollowingPlayer(false) clears: a group told to wait (H) stays where it was put.
   if(this.people.some(m=>m.follow&&m.holdPosition))return;
   for(const m of this.people){
    if(m===attacker||m.officer||!m.follow||m.health<=0||m.down>0)continue;
    this.killPedOnFoot(m,attacker);
   }
  }
  /** A brawler's blow landing on another ped: melee.dat damage scaled by the pedstats pair, the victim's
   * CEventDamage::ComputeAnim with the attacker's fight move, and the victim answers the attacker. */
  private strikeFoe(p:Pedestrian,foe:Pedestrian,fight:MeleeFight,damage:number,weapon:number=WEAPON.unarmed){
   if(pedProofedAgainst(foe,'melee')||!npcDamageReaches(foe,p,weapon,false))return;
   // CEventDamage::AffectsPed's group gate also applies to fists; unlike DoBulletImpact, equal ped types alone do not reject a blow.
   const sourceType=nativePedType(pedTypeName(p));
   if(sourceType!==0&&sourceType!==1&&(p.follow&&foe.follow||this.sameScriptGroup?.(foe,p)))return;
   foe.lastDamagedBy={ped:p};
   const dealt=pedDamageFactor(pedDamageFactor(damage,p.attackMult),foe.defendMult),response=spendPedArmourFloat32(dealt,foe.armour,weapon),before=Math.fround(foe.health);
   foe.armour=response.armour;foe.health=megaPunchBlow(weapon)?0:healthAfterFloat32(before,response.damageHealth);
   const applied=foe.health===0?before:response.damageHealth;
   if(applied+response.damageArmour>0)foe.lastWeaponDamage=weapon;
   this.onMeleeHit?.({...foe.actor.player.position},false);
   if(this.keepCPRAfterDamage(foe))return;
   const q=p.actor.player.position,from={x:q.x,z:q.z};
   const reaction=this.damageReaction(foe,weapon,applied,from,undefined,false,fight,false,undefined,response.damageArmour);
   this.applyReaction(foe,reaction,from,p);
   if(!foe.health){p.foe=undefined;p.retaliate=0;p.fight=undefined;this.onKill?.({id:foe.id,...pedTypeInfo(foe),recruit:playerGroupMember(this,foe),byPlayer:false},foe);return;}
   if(foe.officer||!foe.mission||this.scriptDecisionMaker?.(foe.decisionMaker)){if(!this.damageResponse(foe,weapon,p)&&!foe.officer)this.killPedOnFoot(foe,p,EVENT.damage);}
   else this.killPedOnFoot(foe,p,EVENT.damage);
  }
  /** SET_SCRIPT_LIMIT_TO_GANG_SIZE (m_nScriptLimitToGangSize, 99 at start) and the player group's
   * CPedGroupMembership::m_separationRange (60, SET_GROUP_SEPARATION_RANGE). */
  scriptGangLimit=99;groupSeparationRange=PLAYER_GROUP_SEPARATION_RANGE;
  /** SET_SCRIPT_LIMIT_TO_GANG_SIZE (iOS 0x1001ffad8): store the byte cap and remove the excess street followers in slot order. */
  setScriptGangLimit(size:number,missionMembers:number){
   this.scriptGangLimit=size&0xff;
   const onFoot=this.streetGroupMembers(),seated=this.playerCarEntry?.recruitedPassengers()??[];
   const remove=followersToRemove(onFoot.length+seated.length,missionMembers,0,this.scriptGangLimit);
   if(!remove)return;
   const recruits=onFoot.map(ped=>({slot:ped.followSlot,release:()=>this.leaveGroup(ped)}));
   for(const rider of seated)recruits.push({slot:(rider.keep as PassengerKeep|undefined)?.slot,release:()=>{
    rider.follow=false;rider.groupDriveBy=undefined;rider.driveBy=undefined;
   }});
   recruits.sort((a,b)=>(a.slot??Number.MAX_SAFE_INTEGER)-(b.slot??Number.MAX_SAFE_INTEGER));
   for(const recruit of recruits.slice(0,remove))recruit.release();
  }
  /** The player's group's default task allocator: RANDOM (CTaskComplexGangFollower), or FOLLOW_LIMITED
   * (CTaskComplexFollowLeaderInFormation) from a mission's cleanup until the next group command. */
  playerGroupAllocator:'random'|'followLimited'='random';
  /** CMissionCleanup::Process restores the group allocator and separation (iOS 0x1001ca4a4), then the recruitment limit (0x1001ca534). */
  missionCleanup(){
   this.playerGroupAllocator='followLimited';
   this.groupSeparationRange=PLAYER_GROUP_SEPARATION_RANGE;
   this.scriptGangLimit=99;
  }
  /** CPlayerPed::ProcessGroupBehaviour's buttons, GROUP_CONTROL_FWD (G) and GROUP_CONTROL_BWD (H), on foot (iOS
   * 0x1003615d8; unreversed in the reference). The game's help text states the rules: "Hold PED_LOCK_TARGET to target a
   * gang member and press GROUP_CONTROL_FWD or GROUP_CONTROL_BWD to recruit him to your group"; "Press GROUP_CONTROL_BWD
   * to instruct your gang to stay in position or GROUP_CONTROL_FWD to instruct them to follow you". Targeting anyone
   * else gives no order. Holding either for 1.2 s disbands the group (stepGroupButtonHold, `disbandGroup`). `target` is
   * what the player targets while holding the target button: the ped under a gun's crosshair (`handle`, -1 for none),
   * else the nearest ped ahead within the weapon's target range. `recruit` false (m_bGroupStuffDisabled) refuses the
   * recruit. */
  /** Y and N at a ped the player targets (CPad::ConversationYesJustDown and ConversationNoJustDown, the d-pad's right
   * and left, with PED_LOCK_TARGET held). What the player's line sets off belongs to CPedToPlayerConversations::Update
   * and CPlayerPed code the reference leaves unreversed, so the answers are AUTHORED after the retail game:
   * - Y: the ped stops, turns to him and answers in kind.
   * - N: a member of a rival gang, or a tough ped (decision maker 3), squares up and comes for him (road rage's turn,
   *   fist shake and kill-on-foot); a weak ped (4) runs; a Families member, a cop or anyone else answers with a threat
   *   and the finger, then goes on.
   * Returns what the ped does, or 'none' with nobody targeted. */
  converse(kind:'yes'|'no',target:{handle?:number;range:number}):'reply'|'fight'|'flee'|'none'{
   const p=this.talkTarget(target);if(!p)return 'none';
   const delay=.6+Math.random()*.4;
   if(kind==='yes'){p.chat={time:delay+2.2,delay,reply:'greet',fist:false};return 'reply';}
   const rival=p.gang!==undefined&&p.gang!==1&&!p.follow,tough=!p.officer&&p.gang===undefined&&p.decisionMaker===3,weak=!p.officer&&p.gang===undefined&&p.decisionMaker===4;
   if(rival||tough){p.loiter=true;p.rage={phase:'face',time:0};this.onThreat?.(p,{...p.actor.player.position});return 'fight';}
   if(weak){this.fleeFromPlayer(p,30);return 'flee';}
   p.chat={time:delay+2.2,delay,reply:'threat',fist:!p.officer};return 'reply';
  }
  /** Whether Y or N would reach someone now: a touch screen shows its Yes and No by it (the port's REPLY_YES and _NO). */
  canTalk(target:{handle?:number;range:number}){return !!this.talkTarget(target);}
  /** The ped Y and N speak to: the targeted one, else the nearest ahead within `range`; nobody running from or fighting
   * the player stops to talk. */
  private talkTarget(target:{handle?:number;range:number}){
   if(this.sim.player.health<=0)return undefined;
   const candidates=this.people.filter(p=>p.health>0&&p.down===0&&p.stealth===undefined&&!p.mission);
   const p=this.targetAmong(candidates,target);
   if(!p||p.flee>0||p.retaliate>0||p.rage||p.fight)return undefined;
   return p;
  }
  groupControl(button:'forward'|'back',target?:{handle?:number;range:number},recruit=true):'joined'|'full'|'follow'|'stay'|'none'{
   if(this.sim.player.health<=0)return 'none';
   const crew=this.people.filter(p=>p.follow&&p.health>0);
   const mark=target&&this.targetedRecruit(target);
   if(mark){
    if(!recruit)return 'none';
    if(crew.length>=this.groupRoom())return 'full';
    mark.follow=true;mark.holdPosition=undefined;mark.flee=0;mark.foe=undefined;this.leaveParty(mark);
    if(!mark.weapon&&mark.weaponType===undefined){const w=weaponWhenJoiningGang({recruitAk:CHEATS.isActive('recruitAk'),rocketMayhem:CHEATS.isActive('rocketMayhem')});this.giveWeapon(mark,w.type,w.ammo);}
    // MakeThisPedJoinOurGroup sets the group's separation range back to 120 with every recruit.
    this.groupSeparationRange=PLAYER_GROUP_SEPARATION_RANGE;
    this.onRecruit?.(mark);
    return 'joined';
   }
   // Targeting anyone else (a member, a stranger), the buttons give no order.
   if(target&&this.targetAmong(this.people.filter(p=>p.health>0),target))return 'none';
   if(!crew.some(m=>!m.ignoresGroupCommands))return 'none';
   const follow=button==='forward';
   if(this.acceptGroupOrder?.(follow)===false)return 'none';
   this.orderFollowers(follow);
   return follow?'follow':'stay';
  }
  orderFollowers(follow:boolean){
   // TellGroupToStartFollowingPlayer puts the group back on RANDOM, for following or waiting alike.
   this.playerGroupAllocator='random';
   for(const m of this.people){
    if(!m.follow||m.health<=0||m.ignoresGroupCommands)continue;
    m.holdPosition=follow?undefined:{...m.actor.player.position};m.followPaused=undefined;
   }
  }
  /** CPlayerPed::DisbandPlayerGroup (iOS 0x100365814), as a held group button sets it off: CJ says
   * CTX_GLOBAL_ORDER_DISBAND_ONE or _MANY (no speech banks are local) and CPedGroupMembership::RemoveAllFollowers(true)
   * lets every follower go but a mission's (ePedCreatedBy PED_MISSION), so the script's peds stay. */
  disbandGroup(){
   const listening=this.people.filter(p=>p.follow&&p.health>0&&!p.mission&&!p.ignoresGroupCommands);
   for(const m of listening)this.leaveGroup(m);
   return listening.length>0;
  }
  /** The living Families member the player targets, not yet in his group. */
  /** What the group buttons would do now (a touch screen shows its Recruit, Follow and Stay by it, the port's
   * GANG_RECRUIT, GANG_FOLLOW and GANG_HOLD widgets): whether `target` names a Families member who would join (with
   * room in the group), and how many of the crew listen to the player's commands. */
  groupOffer(target?:{handle?:number;range:number}){
   if(this.sim.player.health<=0)return {recruit:false,crew:0};
   const crew=this.people.filter(p=>p.follow&&p.health>0);
   const recruit=!!target&&!!this.targetedRecruit(target)&&crew.length<this.groupRoom();
   return {recruit,crew:crew.filter(m=>!m.ignoresGroupCommands).length};
  }
  /** A Families member is m_nPedType PED_TYPE_GANG2: a street one by his gang, a script's by CREATE_CHAR's type (SWEET7's
   * two at Grove). A ped never to be targetted (bNeverEverTargetThisPed) is not one the player can target to recruit. */
  private targetedRecruit(target:{handle?:number;range:number}){
   const anyone=this.recruitAnyone();
   return this.targetAmong(this.people.filter(p=>!p.officer&&p.health>0&&p.down===0&&(p.gang===1||p.scriptPedType===PED_TYPE_GANG2||anyone)&&!p.neverTargeted&&!p.follow&&!(p.retaliate>0)),target);
  }
  /** CHEAT_WANNA_BE_IN_MY_GANG, _NO_ONE_CAN_STOP_US or _ROCKET_MAYHEM: anyone joins the player's group, not only a
   * Families member (ProcessGroupBehaviour and MakeThisPedJoinOurGroup read the three together). */
  private recruitAnyone(){return CHEATS.isActive('recruitPistol')||CHEATS.isActive('recruitAk')||CHEATS.isActive('rocketMayhem');}
  /** How many the player's group may hold for a recruit to join (recruitRoom). */
  /** The current native STAT_TOTAL_RESPECT, including script changes and restored stats. */
  totalRespect?:()=>number;
  private maxGroupMembers(){return maxGroupMembers(this.totalRespect?.()??0);}
  private groupRoom(){return recruitRoom(this.maxGroupMembers(),this.scriptGangLimit,this.cityUnlocked?.()??0,this.recruitAnyone());}
  /** Of `candidates`, the one `target` names: the ped under the crosshair (`handle`), else the nearest within `range`
   * ahead of the player (within 45° of his heading). */
  private targetAmong(candidates:Pedestrian[],target:{handle?:number;range:number}){
   if(target.handle!==undefined)return candidates.find(p=>p.collider.handle===target.handle);
   const origin=this.sim.player.position,h=this.sim.player.heading,ahead={x:Math.sin(h),z:Math.cos(h)};
   return candidates.map(p=>{const dx=p.actor.player.position.x-origin.x,dz=p.actor.player.position.z-origin.z,d=Math.hypot(dx,dz);return {p,d,along:d?(dx*ahead.x+dz*ahead.z)/d:1};})
    .filter(t=>t.d<=target.range&&t.along>Math.SQRT1_2).sort((a,b)=>a.d-b.d)[0]?.p;
  }
  /** Whether the group buttons command the group now (CPlayerPed::ProcessGroupBehaviour, iOS 0x1003615d8): it has a
   * member (CountMembersExcludingLeader, the script's members included) and the player targets nobody. Only then does a
   * held button count toward disbanding it. */
  groupCommandable(target?:{handle?:number;range:number}){
   if(this.sim.player.health<=0||!this.people.some(p=>p.follow&&p.health>0))return false;
   return !target||!this.targetAmong(this.people.filter(p=>p.health>0),target);
  }
  /** MAKE_ROOM_IN_PLAYER_GANG_FOR_MISSION_PEDS (unreversed): room for `room` more in the player's group, whose size is
   * FindMaxNumberOfGroupMembers (at most the script's limit). The street recruits go first, as
   * CPedGroupMembership::RemoveNFollowers passes over the members a mission made, which `missionMembers` counts. */
  makeRoomForMissionPeds(room:number,missionMembers:number){
   const crew=this.people.filter(p=>p.follow&&p.health>0&&!p.mission);
   for(const m of crew.slice(0,followersToRemove(crew.length,missionMembers,room,Math.min(this.maxGroupMembers(),this.scriptGangLimit))))this.leaveGroup(m);
  }
  private restorePartyDecisionMaker(m:Pedestrian){
   if(m.decisionMaker===0&&m.decisionMakerInGroup!==undefined){m.decisionMaker=m.decisionMakerInGroup;m.decisionMakerInGroup=undefined;}
  }
  private addPartyFollower(party:NonNullable<Pedestrian['party']>,p:Pedestrian){
   let slot=0;
   while(party.members.some(m=>m.partyFollowerSlot===slot))slot++;
   p.party=party;p.partyFollowerSlot=slot;
   const next=party.members.findIndex(m=>m.partyFollowerSlot!==undefined&&m.partyFollowerSlot>slot);
   party.members.splice(next<0?party.members.length:next,0,p);
  }
  private leaveParty(p:Pedestrian){
   const party=p.party;if(!party)return;
   const detach=(m:Pedestrian)=>{this.stopGangLean(m);m.party=undefined;m.partyFollowerSlot=undefined;m.hangout=undefined;m.lookTarget=undefined;this.restorePartyDecisionMaker(m);};
   const rest=party.members.filter(m=>m!==p&&m.health>0);
   for(const m of party.members)if(!rest.includes(m))detach(m);
   party.members.splice(0,party.members.length,...rest);
   if(rest.length&&!rest.includes(party.leader)){
    // AppointNewLeader chooses the first remaining follower slot.
    party.leader=rest[0];
    party.leader.partyFollowerSlot=undefined;
    this.startGangHangout(party.leader,rest.length);
   }
  }
  /** A car touching an upright pedestrian. The response is the ped branch of
   * CPhysical::ApplyCollision, with the car counting ten times its mass; car and ped
   * colliders do not push each other in the solver. Use the strongest closing
   * contact, including rotation, for one damage decision per vehicle. */
  private carStrikesPed(striker:PedStriker,p:Pedestrian){
   type V={x:number;y:number;z:number};
   const toNative=(v:V):V=>({x:v.x,y:-v.z,z:v.y}),fromNative=(v:V):V=>({x:v.x,y:v.z,z:-v.y}),car=striker.car;
   const body=striker.body,at=p.body.translation(),physics=striker.nativeBody;
   const heading=p.actor.player.heading,pedSpeed=p.actor.player.speed;
   const contact=vehiclePedContact(body,physics,at,p.body.rotation(),
    {x:Math.sin(heading)*pedSpeed+p.impulse.x,y:0,z:Math.cos(heading)*pedSpeed+p.impulse.z});
   if(!contact)return;
   const {impact,normal,point,linear:linvel,moveSpeed}=contact;
   // ApplyCollision's ReportCollision both ways: the car's intensity over its mass, the ped's over his.
   if(car)this.onCarPedCollision?.(car,p.collider.handle,point,normal,impact.vehicleIntensity/physics.mass,impact.pedIntensity/PED_MASS);
   const addCarForce=(force:V)=>{const dv=fromNative(force);body.setLinvel({x:linvel.x+dv.x/physics.mass*50,y:linvel.y+dv.y/physics.mass*50,z:linvel.z+dv.z/physics.mass*50},true);};
   const speed=Math.hypot(linvel.x,linvel.z),crime=()=>{if(striker.occupied)this.law?.registerCrime(pedTypeInfo(p).officer?CRIME.killCopPedWithCar:CRIME.killPedWithCar,`ped:${p.id}`,this.policeDontCare(`ped:${p.id}`));};
   // A train kills a ped it strikes when its move speed along the impact velocity passes 0.2 a frame (or the ped is
   // already down and it moves over 0.0224 a frame), whatever the intensity: KillPedWithCar with twice the intensity.
   const trainMove=moveSpeed,impactVelocity={x:impact.pedForce.x/PED_MASS,y:impact.pedForce.y/PED_MASS,z:impact.pedForce.z/PED_MASS};
   const trainKills=!!striker.train&&(trainMove.x*impactVelocity.x+trainMove.y*impactVelocity.y+trainMove.z*impactVelocity.z>.2||p.down>0&&trainMove.x**2+trainMove.y**2+trainMove.z**2>.0005);
   // The pedestrian's SetDamagedPieceRecord uses the opposite normal from the vehicle.
   const kind=pedVehicleImpact(impact.pedIntensity*(trainKills?2:1),-normal.y);
   // CEventDamage::GetSourceEntity resolves a vehicle to its driver. A passenger does not count.
   if(kind==='push'||(p.onlyDamagedByPlayer&&!striker.occupied)||p.proofs?.collision){
    addCarForce(impact.vehicleForce);
    const push=fromNative(impact.pedForce);
    p.impulse.x+=push.x/PED_MASS*50;p.impulse.z+=push.z/PED_MASS*50;
    return;
   }
   const r=body.rotation(),q=new Quaternion(r.x,r.y,r.z,r.w),axis=(x:number,y:number,z:number)=>toNative(new Vector3(x,y,z).applyQuaternion(q));
   const side=browserLocalDirection(heading,-linvel.x,-linvel.z) as 0|1|2|3,t=body.translation();
   const severe=kind==='severe'?killPedWithCarTask({carPosition:toNative(t),right:axis(1,0,0),forward:axis(0,0,-1),up:axis(0,1,0),boundsMin:physics.boundsMin,boundsMax:physics.boundsMax,
    carMoveSpeed:moveSpeed,carMass:physics.mass,pedPosition:toNative(at),pedHitSide:side}):undefined;
   // Both branches send CEventDamage through the same defence and armour calculation.
   const weapon=severe?.weapon??WEAPON.rammedByCar;
   const damage=spendPedArmourFloat32(pedDamageFactor(severe?.damage??30,p.defendMult),p.armour,weapon);
   p.armour=damage.armour;p.health=healthAfterFloat32(p.health,damage.damageHealth);
   p.lastDamagedBy=car?{car}:{};p.lastWeaponDamage=weapon;
   if(severe&&striker.occupied){const shake=runOverShake(Math.hypot(linvel.x,linvel.y,linvel.z)/50,physics.mass);this.onPlayerCarKill?.(shake.time,shake.frequency);}
   const force=impact.vehicleForce,extra=severe?.vehicleForce;
   addCarForce(extra?{x:force.x+extra.x,y:force.y+extra.y,z:force.z+extra.z}:force);
   const thrown=severe?fromNative(severe.pedMoveSpeed):linvel,pos=p.actor.player.position;
   const death=p.health<=0?computeDeathAnim({weapon,pedPiece:severe?.pedPiece??PED_PIECE.torso,direction:severe?.direction??side,health:0,damageArmour:damage.damageArmour,damageHealth:damage.damageHealth,
    victim:{player:false,inVehicle:false,moveState:this.moveState(p),upperBodyOnly:!!p.flags?.upperBodyDamageAnimsOnly,fallingOrGettingUp:false,headBelowRoot:false},source:{ped:false,player:striker.occupied},nextRandom:()=>this.damageRandom.next()}):undefined;
   this.hit(p,thrown.x||pos.x-t.x,thrown.z||pos.z-t.z,Math.min(10,speed*.6),death?.clip??'ko_skid_front',1000);
   if(!severe)p.impulse={x:linvel.x*.75,z:linvel.z*.75};
   crime();
   if(p.health<=0){
    if(severe)p.impulse={x:thrown.x*50,z:thrown.z*50};
    p.down=Infinity;p.view.playReaction(death?.clip??'ko_skid_front',Infinity);
    if(severe?.crunch&&car)this.onCarCrunch?.(car);
    this.onKill?.({id:p.id,...pedTypeInfo(p),recruit:playerGroupMember(this,p),byPlayer:false,byPlayerVehicle:striker.occupied},p);
   }
  }
  /** CPedPlacement::IsPositionClearOfCars for a fallen ped: the first car whose collision covers the 0.25 sphere at the
   * ped's origin (a unit above the feet). Bikes are not in the car list, so any car found holds the ped down. */
  private carOver(p:Pedestrian,cars:Iterable<WorldCar>){
   const q=p.actor.player.position,origin={x:q.x,y:q.y+1,z:q.z};
   for(const car of cars){
    if(!car.car.body.isEnabled())continue;
    const c=car.car.body.translation(),reach=(car.boundRadius??Infinity)+GET_UP_CLEAR_RADIUS;
    if((c.x-origin.x)**2+(c.z-origin.z)**2>reach*reach)continue;
    for(let i=0;i<car.car.body.numColliders();i++){const collider=car.car.body.collider(i);if(!collider.isSensor()&&collider.intersectsShape(GET_UP_PROBE,origin,NO_ROTATION))return car;}
   }
   return undefined;
  }
  /** CTaskComplexFallAndGetUp given by a script (TASK_FALL_AND_GET_UP): the fall clip, `lieMs` on the ground, then the
   * get-up, as a blow's knockdown, but with no blow behind it: no push, nobody frightened, no flight after. */
  private scriptFall(p:Pedestrian,clip:string,lieMs:number){
   if(p.down>0)return;
   const fall=p.view.reactionDuration(clip)??1,getUp=p.view.reactionDuration(getUpClip(clip))??1.37;
   p.down=fall+lieMs/1000+getUp;p.fallClip=clip;p.stuckUnderCar=false;p.impulse={x:0,z:0};
   p.view.playReaction(clip,fall+lieMs/1000);
   setFallenCollider(p);
  }
  /** CTaskComplexFallAndGetUp: the fall clip, `lieMs` on the ground, then the get-up. A weapon's knockdown lies
   * 1000 / (m_nWeaponShootingRate / 40) ms; a car, a fall or being run over, 1000 ms (EventHandler::ComputeDamageResponse). */
  private hit(p:Pedestrian,x:number,z:number,strength:number,clip='ko_skid_front',lieMs=1000/((p.shootingRate??40)/40)){
  if(p.down>0)return;
  const fall=p.view.reactionDuration(clip)??1,getUp=p.view.reactionDuration(getUpClip(clip))??1.37;
  p.down=fall+lieMs/1000+getUp;this.hits++;p.fallClip=clip;p.stuckUnderCar=false;
  const length=Math.hypot(x,z)||1;p.impulse={x:x/length*strength,z:z/length*strength};
  p.view.playReaction(clip,fall+lieMs/1000);
  // A low collider allows the vehicle to pass over a knocked-down civilian.
  setFallenCollider(p);
  // The impact interrupts walking until get-up. Apply the same panic policy to
  // the victim and ambient bystanders, preserving explicit flee tasks.
  this.frighten(p.actor.player.position,12,p);
  if(this.canPanic(p))p.fleeFrom={x:p.actor.player.position.x-x/length*2,z:p.actor.player.position.z-z/length*2};
 }
   punch(){
    if(this.cooldown>0||this.sim.player.health<=0||!this.sim.player.grounded||this.sim.player.crouched)return false;
    // Module 1 shared chain (src/combat/meleeChain.ts, melee.dat UNARMED_1):
    // landed strikes link jab->cross->hook inside chain+0.25 s, whiffs reset.
    const now=typeof performance!=='undefined'?performance.now()/1000:0;
    const prevStage=NATIVE_UNARMED_STAGES[this.combo];
    const next=this.combo=nextChainIndex(this.combo, now-this.lastPunchAt, prevStage.chain);
    const anim=next===1?'fighta_2':next===2?'fighta_3':'fighta_1';
    this.cooldown=chainCooldown(NATIVE_MELEE_COMBOS.UNARMED, next);
   // Lock on via FindPedToAttack: closest to the camera-forward line (gang discount).
   // Lock-on only corrects inside the frontal cone: swings from behind whiff
   // instead of snapping the fighter 180° (CTaskSimpleFight faces first, the
   // hit lands only while aligned at its hit frame).
    const origin=this.sim.player.position;let heading=this.sim.player.heading;
    const fwd={x:Math.sin(heading),z:Math.cos(heading)};
    const frontal=(dx:number,dz:number,hx:number,hz:number)=>inStrikeCone(dx,dz,hx,hz);
    const candidate=this.people.filter(p=>p.health>0).map(p=>({p,dx:p.actor.player.position.x-origin.x,dz:p.actor.player.position.z-origin.z,dy:p.actor.player.position.y-origin.y}))
     .filter(t=>Math.hypot(t.dx,t.dz)<NATIVE_UNARMED_RANGE+0.6&&Math.abs(t.dy)<1&&frontal(t.dx,t.dz,fwd.x,fwd.z))
     .sort((a,b)=>attackLineDistance(origin,fwd,{x:a.p.actor.player.position.x,z:a.p.actor.player.position.z},false)-attackLineDistance(origin,fwd,{x:b.p.actor.player.position.x,z:b.p.actor.player.position.z},false))[0];
    if(candidate){heading=Math.atan2(candidate.dx,candidate.dz);this.sim.player.heading=heading;}
    this.playerView()?.playReaction(this.catalog?.animations[anim]?anim:'fighta_1',.55);
    const moving=this.sim.player.speed>6;
    const target=this.people.filter(p=>p.health>0).map(p=>({p,dx:p.actor.player.position.x-origin.x,dz:p.actor.player.position.z-origin.z,dy:p.actor.player.position.y-origin.y})).filter(t=>Math.hypot(t.dx,t.dz)<NATIVE_UNARMED_RANGE&&Math.abs(t.dy)<1&&inStrikeCone(t.dx,t.dz,Math.sin(heading),Math.cos(heading))).sort((a,b)=>Math.hypot(a.dx,a.dz)-Math.hypot(b.dx,b.dz))[0];
    if(target){
     const distance=Math.hypot(target.dx,target.dz),ray=new RAPIER.Ray({...origin,y:origin.y+1},{x:distance>1e-4?target.dx/distance:Math.sin(heading),y:0,z:distance>1e-4?target.dz/distance:Math.cos(heading)});
     if(distance>.01&&this.sim.world.castRay(ray,distance,true,RAPIER.QueryFilterFlags.ONLY_FIXED)){this.combo=0;return false;}
     const ground=target.p.down>0;
     // Shared melee.dat resolution: AGROUND 25, AMOVING 5, else stage damage.
     const struck=resolveStrike(NATIVE_MELEE_COMBOS.UNARMED, { stage: next, moving, victimDown: ground });
     this.lastPunchAt=now;
     this.pendingStrikes.push({target:target.p.id,heading,damage:struck.damage,delay:struck.delay,ground,combo:next});
     return true;
    }
   this.combo=0;
   return false;
  }
  private resolveStrike(s:{target:number;heading:number;damage:number;ground:boolean;combo:number}){
   const target=this.people.find(p=>p.id===s.target);if(!target||target.health<=0)return;
   const origin=this.sim.player.position;
   const dx=target.actor.player.position.x-origin.x,dz=target.actor.player.position.z-origin.z;
   if(Math.hypot(dx,dz)>NATIVE_UNARMED_RANGE+0.3||Math.abs(target.actor.player.position.y-origin.y)>1.2)return;
   // Hit-frame alignment: turning away during the swing wastes the strike.
   const hx=Math.sin(this.sim.player.heading),hz=Math.cos(this.sim.player.heading),flat=Math.hypot(dx,dz);
   if(flat>1e-4&&(dx*hx+dz*hz)/flat<=.35)return;
    // GenerateDamageEvent reports DAMAGED_PED at once; CEventDamage queues the cop variant for a cop.
    const dontCare=this.policeDontCare(`ped:${target.id}`);this.law?.crime(CRIME.damagedPed,`ped:${target.id}`,dontCare);this.law?.registerCrime(pedTypeInfo(target).officer?CRIME.damagedCop:CRIME.damagedPed,`ped:${target.id}`,dontCare);
    if(!pedProofedAgainst(target,'melee'))target.health=healthAfter(target.health,playerPunchDamage(s.damage,target.defendMult));
   // CDarkel::RegisterKillByPlayer asks IsMember before the member is let go: whether he was a recruit when hit.
   const wasRecruit=playerGroupMember(this,target);
   if(target.follow){target.follow=false;target.foe=undefined;}
   if(!target.health)this.onKill?.({id:target.id,...pedTypeInfo(target),recruit:wasRecruit,byPlayer:true},target);
   if(!target.health){const tq=target.actor.player.position,tfrom={x:tq.x-Math.sin(s.heading),z:tq.z-Math.cos(s.heading)};this.applyReaction(target,this.damageReaction(target,WEAPON.unarmed,s.damage,tfrom,undefined,true),tfrom);}
   else if(s.combo===2||s.ground)this.hit(target,Math.sin(s.heading),Math.cos(s.heading),4);
   else{this.hits++;target.view.playReaction('hit_front');target.stagger=0.5;if(!this.catalog?.decisionMakers[target.decisionMaker])this.frighten(target.actor.player.position,12);this.onPain?.(target,{...target.actor.player.position});}
    this.onMeleeHit?.({...target.actor.player.position},true);
    // The decision maker's answer to EVENT_DAMAGE; without the decision files, the shared temper routing
    // (src/ped/brain.ts): hotheads fight, the rest flee.
    if(!this.damageResponse(target,WEAPON.unarmed)){
     const decision=decideDamageResponse({ temper: target.temper, officer: target.officer, alreadyFighting: target.retaliate>0, healthAfter: target.health });
     applyDamageResponse(target, decision);
     if(decision==='flee')target.fleeFrom={...origin};
    }
  }
  /** A vehicle as CEventPotentialGetRunOver needs it, or undefined when it is not moving. */
  /** The moving vehicles for this step's run-over scan, built once in beforeStep for every ped. */
  private runOverVehicles:(GetRunOverVehicle&{body:RAPIER.RigidBody})[]=[];
  /** CPed::DeadPedMakesTyresBloody for a body lying at `at` (browser space); see nativeTyreBlood.ts. */
  private deadPedMakesTyresBloody(at:{x:number;y:number;z:number},cars:Iterable<WorldCar>){
   const ped={x:at.x,y:-at.z,z:at.y};
   for(const car of cars){
    const body=car.car.body;if(!body.isEnabled()||car.wrecked)continue;
    const t=body.translation();if(Math.abs(t.x-ped.x)>=10||Math.abs(-t.z-ped.y)>=10)continue;
    const r=body.rotation(),q=new Quaternion(r.x,r.y,r.z,r.w),v=body.linvel(),native=(w:Vector3)=>({x:w.x,y:-w.z,z:w.y});
    const physics=car.nativeBody;
    const hits=deadPedTyreBlood(ped,{position:{x:t.x,y:-t.z,z:t.y},right:native(new Vector3(1,0,0).applyQuaternion(q)),forward:native(new Vector3(0,0,-1).applyQuaternion(q)),
     moveSpeed2DSq:(v.x**2+v.z**2)/2500,mass:physics.mass,boundsMin:physics.boundsMin,boundsMax:physics.boundsMax,wheelsOnGround:car.wheelGround.map(g=>!!g),bloody:car.wheelBlood});
    for(const hit of hits){
     car.wheelBlood[hit.wheel]=true;
     if(hit.moveForce){const lv=body.linvel();body.setLinvel({x:lv.x,y:lv.y+hit.moveForce.z/physics.mass*50,z:lv.z},true);}
     if(hit.turnForce){
      // ApplyTurnForce: the arm from the centre of mass, crossed with the force, over the turn mass.
      const com=body.worldCom(),f=hit.turnForce.force,point={x:t.x+hit.turnForce.point.x,y:t.y+hit.turnForce.point.z,z:t.z-hit.turnForce.point.y};
      const arm={x:point.x-com.x,y:-(point.z-com.z),z:point.y-com.y},turn={x:arm.y*f.z-arm.z*f.y,y:arm.z*f.x-arm.x*f.z,z:arm.x*f.y-arm.y*f.x};
      const w=body.angvel(),k=50/physics.turnMass;body.setAngvel({x:w.x+turn.x*k,y:w.y+turn.z*k,z:w.z-turn.y*k},true);
     }
    }
   }
  }
  private runOverVehicle(car:WorldCar|PedBike,body:RAPIER.RigidBody,t:RAPIER.Vector){
   if(!car.occupied&&!car.autopilot)return;
   const v=body.linvel(),q=body.rotation(),rot=new Quaternion(q.x,q.y,q.z,q.w);
   const f=new Vector3(0,0,-1).applyQuaternion(rot),r=new Vector3(1,0,0).applyQuaternion(rot);
   const fl=Math.hypot(f.x,f.z),rl=Math.hypot(r.x,r.z);if(fl<1e-3||rl<1e-3)return undefined;
   const forward={x:f.x/fl,z:f.z/fl},forwardSpeed=(v.x*f.x+v.y*f.y+v.z*f.z)/50,horn=(car.horn?.counter??0)>0;
   // A stopped vehicle warns nobody in its path, but a honking player's warns those near it.
   if(Math.abs(forwardSpeed)<.01&&!(car.occupied&&horn))return undefined;
   const b=car.nativeBody;
   return {body,position:{x:t.x,z:t.z},height:t.y,forward,right:{x:r.x/rl,z:r.z/rl},forward3:{x:f.x,y:f.y,z:f.z},right3:{x:r.x,y:r.y,z:r.z},
    boundsMin:{x:b.boundsMin.x,y:b.boundsMin.y},boundsMax:{x:b.boundsMax.x,y:b.boundsMax.y},forwardSpeed,horn,playerDriven:!!car.occupied,aiDriven:!car.occupied&&!!car.autopilot&&(!('inActiveRange' in car)||car.inActiveRange()),
    scanHalf:'pedDangerScan' in car?car.pedDangerScan:undefined};
  }
  /** CEventPotentialGetRunOver on a street ped: the scan stand-in, the reversed response and the tasks it
   * starts. Returns the speed the task asks for, or undefined when no task drives the ped. */
  private stepGetRunOver(p:Pedestrian,dt:number):number|undefined{
   const state=p.actor.player;
   if(p.health<=0||p.down>0||p.stealth!==undefined||p.onFire>0){
    if(p.evade)p.impulse={x:0,z:0};
    p.evade=undefined;p.carReact=undefined;return undefined;
   }
   // CEventPotentialGetRunOver (priority 51) displaces a gun aimed at the ped (50) but not a hurt ped's CEventDamage
   // (65), and HandleEvents drops a repeat while its response runs: a ped fleeing a horn rolls no new horn reaction.
   // Its AffectsPed has no combat test: a ped fighting over a shot (35) or a hated sighting (26) still gets out of the
   // way, the kill task (the non-temporary response) resuming after the dodge.
   // The vehicle-collision scan raises the event once a 30 fps game frame, so its random response rolls that often.
   if(this.frameDue&&!p.evade&&!p.carReact&&this.takesPriority(p,EVENT.potentialGetRunOver)){
    for(const v of this.runOverVehicles){
     if(v.body===p.knockedFromBike?.body||!potentialGetRunOver({x:state.position.x,z:state.position.z,height:state.position.y},v))continue;
     const r=vehiclePotentialCollisionResponse({ped:state.position,isCop:p.officer,createdByGame:!p.mission,vehicle:v,random01:this.damageRandom.next()/32768,randomInt1000:this.damageRandom.next()%1000,respondingToRunOver:false,randomRange:(a,b)=>a+this.damageRandom.next()%(b-a)});
     const face={...v.position};
     if(r.task==='evasiveStep'||r.task==='evasiveDive'){
      const along=r.task==='evasiveStep'?-1:1;
      p.evade={kind:r.task==='evasiveStep'?'step':'dive',phase:'turn',time:0,heading:Math.atan2(r.avoid.x*along,r.avoid.z*along),avoid:r.avoid,byPlayer:v.playerDriven};
     }else if(r.task==='handsUp'){
      // CTaskSimpleHandsUp(3000), turned to the vehicle at once.
      state.heading=Math.atan2(face.x-state.position.x,face.z-state.position.z);
      p.carReact={clip:'handsup',time:0,duration:3,face,turned:true,fromFarHorn:false};p.view.playReaction('handsup',3);
     }else if(r.task==='shakeFist'){
      p.carReact={clip:'fucku',time:0,duration:p.view.reactionDuration('fucku')??1.3,face,turned:!r.face,fromFarHorn:false};
     }else if(r.task==='face'){
      p.carReact={time:0,duration:0,face,turned:false,fromFarHorn:true};
     }else if(r.task==='flee'){p.flee=Math.max(p.flee,r.seconds);p.fleeFrom={...v.position};}
     if(r.task!=='none'){p.event={type:EVENT.potentialGetRunOver};p.gunReact=undefined;break;}
    }
   }
   const turn=(heading:number,rate:number)=>{let d=heading-state.heading;d=Math.atan2(Math.sin(d),Math.cos(d));const step=p.headingChange*Math.PI/180*rate*50*dt;state.heading+=Math.max(-step,Math.min(step,d));return Math.abs(d)<=.2;};
   if(p.evade){
    const e=p.evade;e.time+=dt;
    if(e.phase==='turn'){
     // CTaskSimpleAchieveHeading(heading, 2.0, 0.2).
     if(turn(e.heading,2)){
      e.phase='move';e.time=0;p.view.playReaction(e.kind==='step'?'ev_step':'ev_dive',e.lie?(p.view.reactionDuration('ev_dive')??2.33)+e.lie:undefined);
      // CTaskSimpleEvasiveDive::StartAnim: a cop diving from the player's car registers CRIME_VEHICLE_DAMAGE and
      // CRIME_SPEEDING at once.
      if(e.kind==='dive'&&pedTypeInfo(p).officer&&e.byPlayer){this.law?.registerCrimeImmediately(CRIME.vehicleDamage,`ped:${p.id}`);this.law?.registerCrimeImmediately(CRIME.speeding,`ped:${p.id}`);}
     }
     return 0;
    }
    const clip=e.kind==='step'?'ev_step':'ev_dive',length=p.view.reactionDuration(clip)??(e.kind==='step'?1.07:2.33);
    if(e.phase==='move'){
     // EV_DIVE's extracted root curve supplies the moving shift; EV_STEP retains its existing distance response.
     if(e.kind==='step')p.impulse={x:e.avoid.x*1.03/length,z:e.avoid.z*1.03/length};
     else{p.impulse={x:0,z:0};p.animShift=pedReactionMotion(p.view.reactionClipMotion('ev_dive',Math.max(0,e.time-dt),Math.min(length,e.time)),state.heading);}
     if(e.time>=length){
      p.impulse={x:0,z:0};
      if(e.kind==='step'){p.evade=undefined;return undefined;}
      // CTaskSimplePause for the script's time, the dive's last pose held.
      if(e.lie){e.phase='lie';e.time=0;return 0;}
      // No unconscious time; the ped turns a quarter and gets up with GETUP_FRONT (EV_DIVE is a front anim).
      state.heading-=Math.PI/2;e.phase='getup';e.time=0;p.view.playReaction('getup_front');
     }
     return 0;
    }
    if(e.phase==='lie'){if(e.time>=e.lie!){state.heading-=Math.PI/2;e.phase='getup';e.time=0;p.view.playReaction('getup_front');}return 0;}
    if(e.time>=(p.view.reactionDuration('getup_front')??1.37))p.evade=undefined;
    return 0;
   }
   if(p.carReact){
    const c=p.carReact,want=Math.atan2(c.face.x-state.position.x,c.face.z-state.position.z);
    if(!c.turned){if(!turn(want,.5))return 0;c.turned=true;if(c.clip)p.view.playReaction(c.clip);}
    c.time+=dt;if(c.time>=c.duration)p.carReact=undefined;
    return 0;
   }
   return undefined;
  }
  /** CTaskComplexOnFire::ComputeFireDamage and ControlSubTask: fire damage only lowers health, with no
   * CEventDamage and so no flinch. At zero health the ped runs CTaskComplexDie with KO_SHOT_FRONT_0. */
  /** `byPlayer`: the fire was started by the player (TaskComplexOnFire registers the kill to GetEntityStartedFire). */
  private burn(p:Pedestrian,damage:number,byPlayer:boolean){
   this.abortCPR(p);
   p.health=healthAfter(p.health,damage);p.onFire=.25;
   // A fire hurts as WEAPON_FLAMETHROWER.
   if(damage>0)p.lastWeaponDamage=WEAPON.flamethrower;
   if(p.health===0){
    p.onFire=0;p.down=Infinity;setFallenCollider(p);p.view.playReaction('ko_shot_front',Infinity);
    this.onKill?.({id:p.id,...pedTypeInfo(p),recruit:playerGroupMember(this,p),byPlayer},p);
   }
   return {id:p.id,...pedTypeInfo(p)};
  }
  /** CEventGunAimedAt from the player's lock-on (see ped/nativeGunAimedAt). Returns whether the ped was affected. */
  gunAimedAt(handle:number,aimer:{x:number;y:number;z:number}){
   const p=this.people.find(q=>q.collider.handle===handle);if(!p)return false;
   const state=p.actor.player,forward={x:Math.sin(state.heading),z:Math.cos(state.heading)};
   if(!gunAimedAtAffects({ped:state.position,forward,aimer,alive:p.health>0&&p.down===0&&p.stealth===undefined,reacting:!!p.gunReact,sameGroup:playerGroupMember(this,p),
    // SET_SENSE_RANGE changes seeing as well as hearing; otherwise gang types see farther.
    seeingRange:p.ranges?.sense??(/^GANG(?:[1-9]|10)$/i.test(pedTypeName(p)??'')?GANG_SEEING_RANGE:undefined)}))return false;
   // AffectsPed: a cop reports CRIME_AIM_GUN and answers from its own decision maker.
   const officer=pedTypeInfo(p).officer;
   if(officer)this.law?.crime(CRIME.aimGun,`ped:${p.id}`);
   if(!this.takesPriority(p,EVENT.gunAimedAt))return officer;
   const relationship=this.relationshipTo(p);
   const smartFleeing=p.flee>0&&!!p.fleePlayer&&!p.fleePlayer.direct&&(!!p.fleePlayer.tracked||p.event?.type!==EVENT.gunAimedAt);
   const holdsGun=p.officer?this.hasActiveNonMeleeWeapon(p):this.holdsGun(p);
   const response=gunAimedAtResponse({fleeing:smartFleeing,createdByGame:!p.mission,inVehicle:false,holdsGun,friendly:this.friendlyWithPlayer(p)});
   if(response==='flee'){p.event={type:EVENT.gunAimedAt};p.retaliate=0;this.startTrackedPlayerFlee(p,60);return true;}
   if(response==='kill'){p.event={type:EVENT.gunAimedAt};this.killPedOnFoot(p,undefined,EVENT.gunAimedAt);return true;}
   // Gang party members wear GangMbr.ped: friendly (Grove Families) ignore CJ's aimed gun (0% on friend column);
   // non-friendly gang parties rally via CGroupEventHandler::ComputeResponseGunAimedAt.
   if(this.informPartyEvent(p,EVENT.gunAimedAt,relationship,undefined,true))return true;
   // Friendly solo gangsters (e.g. Grove Families not in a party) never surrender to CJ either.
   if(p.gang!==undefined&&relationship===RELATIONSHIP.friend)return false;
   const task=this.decide(p,EVENT.gunAimedAt,relationship);
   if(officer&&task===undefined)return true;
   // Without the decision files: street peds on the rand_norm and rand_weak makers react, rand_tough peds keep going.
   if(task===undefined?p.decisionMaker!==2&&p.decisionMaker!==4:task!==TASK.reactToGunAimedAt){
    if(task===TASK.killPedOnFoot||task===TASK.killPedOnFootStealth||task===TASK.killCriminal){
     p.event={type:EVENT.gunAimedAt};
     if(task!==TASK.killPedOnFoot||isKillTaskAppropriate({createdByMission:!!p.mission,holdsGun,attackerHoldsGun:true}))this.killPedOnFoot(p,undefined,EVENT.gunAimedAt);else this.fleeQuietlyFromPlayerAim(p);
     return true;
    }
    if(task===TASK.smartFleeEntity||task===TASK.fleeEntity||task===TASK.carDriveMissionFleeScene){
     p.event={type:EVENT.gunAimedAt};this.fleeQuietlyFromPlayerAim(p);return true;
    }
    if(task===TASK.fleeAnyMeans){p.event={type:EVENT.gunAimedAt};this.startFleeShooting(p);return true;}
    if(task===TASK.handsUp||task===TASK.cower){
     const clip=task===TASK.handsUp?'handsup':'handscower',duration=task===TASK.handsUp?5:p.view.reactionDuration(clip)??1;
     p.event={type:EVENT.gunAimedAt};p.gunAimPose={clip,remaining:duration};p.turnToFace=undefined;
     if(p.duckTimer!==undefined){p.duckTimer=undefined;state.crouched=false;}
     p.view.playReaction(clip,duration);
     return true;
    }
    if(task===TASK.duck||task===TASK.duckForever){
     p.event={type:EVENT.gunAimedAt};this.startStandaloneDuck(p,task===TASK.duckForever?0x967f/1000:p.duckTimer??5);
     return true;
    }
    return officer;
   }
   p.event={type:EVENT.gunAimedAt};
   p.gunReact=new ReactToGunAimedAt({x:aimer.x,z:aimer.z},p.statFlags,this.damageRandom.next(),p.view.reactionDuration('handscower')??1);
   return true;
  }
  /** One frame of CTaskComplexReactToGunAimedAt. Returns the speed it asks for, or undefined when it no longer drives the ped. */
  private stepGunReact(p:Pedestrian,dt:number){
   const task=p.gunReact!,state=p.actor.player;
   // A hit, a knockdown, a fight or a fresh scare takes over, as a higher-priority event would.
   if(p.health<=0||p.down>0||p.retaliate>0||p.flee>0){p.gunReact=undefined;if(p.view.reactionName==='handsup'||p.view.reactionName==='handscower')p.view.clearReaction();return undefined;}
   const want=Math.atan2(task.aimer.x-state.position.x,task.aimer.z-state.position.z);
   let delta=want-state.heading;delta=Math.atan2(Math.sin(delta),Math.cos(delta));
   // CTaskSimpleAchieveHeading(heading, 0.5, 0.2): half the ped's heading change rate, done within 0.2 rad.
   const before=task.phase,phase=task.step(dt,Math.abs(delta)<=.2);
   switch(phase){
    case 'heading':{const turn=p.headingChange*Math.PI/180*.5*50*dt;state.heading+=Math.max(-turn,Math.min(turn,delta));return 0;}
    case 'handsUp':if(before!=='handsUp')p.view.playReaction('handsup',task.handsUpSeconds);return 0;
    case 'cower':if(before!=='cower')p.view.playReaction('handscower');return 0;
    case 'flee':p.gunReact=undefined;this.startTrackedPlayerFlee(p,60);return undefined;
    // CTaskComplexWanderStandard(PEDMOVE_WALK, NodeHeading of the aimer to the ped), TaskComplexReactToGunAimedAt.cpp:
    // 65-70: a fresh wander along the path network from the nearest node, setting off the way away from the aimer.
    // The walk is the ordinary wander's; steering straight away ground the ped along whatever wall stood behind it.
    case 'wander':{
     if(before!=='wander'){
      const aimer=this.sim.player.position;
      p.wanderDir=wanderSector(state.position.x-aimer.x,-(state.position.z-aimer.z));
      const n=this.nearestNode(state.position);if(n){p.target=n;p.previousNode=undefined;this.chooseTarget(p,true);}
     }
     return undefined;
    }
    default:p.gunReact=undefined;return undefined;
   }
  }
  /** CTaskSimpleFight on a melee.dat combo. ChooseAttackAI picks an opener, then ProcessPed advances through
   * standing moves on their chain frames while fighting control is still asking for an attack. The final clip finishes
   * before the browser's half-second recovery. Each move needs a clear path to its target on the hit frame.
   * CTaskSimpleFightingControl::CalcMoveCommand (reversed) starts no move while the target is 15° or more off the ped's
   * heading; the ped turns toward it at its pedstats heading change rate (CPed::UpdateHeading, degrees per frame).
   * Returns whether a move is in progress. */
  private stepFight(p:Pedestrian,combo:string,clips:NpcMeleeClips,target:NpcMeleeTarget,dt:number,strike:(stage:NpcMeleeMove,damage:number)=>void){
   if(p.stagger>0){p.fight=undefined;return false;}
   const {position,body:targetBody,reachable,ped}=target;
   if(p.fight&&(p.fight.targetBody!==targetBody||p.fight.combo!==combo)){
    if(p.view.reactionName===p.fight.clip)p.view.clearReaction();
    p.fight=undefined;
   }
   const table=NATIVE_MELEE_COMBOS[combo],state=p.actor.player,dx=position.x-state.position.x,dz=position.z-state.position.z,distance=Math.hypot(dx,position.y-state.position.y,dz);
   const pathClear=(point={...position,y:position.y+.9})=>meleePathClear(this.sim.world,{...state.position,y:state.position.y+.9},point,p.body,targetBody);
   const start=(stage:NpcMeleeMove)=>{
    const fight={targetBody,combo,clip:clips[stage],stage,time:0,struck:false};
    p.fight=fight;p.view.playMeleeReaction(fight.clip,stage===3);
    return fight;
   };
   let delta=Math.atan2(dx,dz)-state.heading;while(delta>Math.PI)delta-=2*Math.PI;while(delta<-Math.PI)delta+=2*Math.PI;
   const turn=p.headingChange*Math.PI/180*50*dt,step=Math.max(-turn,Math.min(turn,delta));state.heading+=step;
   let fight=p.fight;
   if(!fight){
    if(!reachable||distance>table.range||p.meleeCooldown>0||Math.abs(delta-step)>=FIGHT_CTRL_MAX_ATTACK_ANGLE)return false;
    const opener=npcMeleeOpener(combo,p.allowedAttackMoves??0,this.meleeRandom(),!!target.protectWantedPlayer,()=>{
     const view=ped?.view;
     if(!ped||!view||!p.view.hasReaction(clips[3])||view.inVehiclePose)return false;
     // A simple fall whose landing clip is still running fails FindTargetOnGround. A completed fall can be targeted.
     if(ped.down&&!ped.gettingUp&&!view.reactionPlayedOut)return false;
     const {crouched,heading}=ped.actor.player,radius=table.ground.radius;
     if(!groundMeleeTargetWithinReach(dx,dz,heading,radius,true,false))return false;
     view.update(ped.actor,1);
     const head=view.headPosition();
     return groundMeleeTargetWithinReach(dx,dz,heading,radius,!!head&&head.y<state.position.y+PED_ORIGIN_HEIGHT-.2,crouched);
    });
    if(!pathClear(opener===3?{...position,y:position.y+.25}:undefined))return false;
    fight=start(opener);
   }
   const stage=fight.stage===3?table.ground:table.stages[fight.stage],reach=table.range+stage.radius;
   fight.time+=dt;
   if(!fight.struck&&fight.time>=stage.hit){
    fight.struck=true;
    const aimed=reachable&&distance<=reach&&inStrikeCone(dx,dz,Math.sin(state.heading),Math.cos(state.heading));
    let contact=false;
    if(aimed){
     if(ped?.view){
      // FightStrike samples body spheres at the selected hit level. FightHitPed rejects CJ during TASK_SIMPLE_GET_UP.
      if(!ped.view.inVehiclePose&&!(targetBody===this.sim.playerBody&&ped.gettingUp)){
       ped.view.update(ped.actor,1);
       const probes=meleeStrikeProbes(state.position,state.heading,stage);
       const point=meleeSphereContact(probes,stage.radius,ped.view.hitSpheres());
       contact=!!point&&pathClear(point);
      }
     }else contact=pathClear();
    }
    if(contact){
     strike(fight.stage,stage.damage);
     if(p.fight!==fight)return false;
    }
   }
   const clip=p.view.reactionDuration(fight.clip)??stage.chain;
   if(fight.stage<2&&fight.time>=Math.max(stage.hit,Math.min(stage.chain,clip))&&reachable&&distance<=reach&&Math.abs(delta-step)<FIGHT_CTRL_MAX_ATTACK_ANGLE&&pathClear()){
    start(fight.stage===0?1:2);
   }else if(fight.time>=Math.max(stage.hit,clip)){
    p.fight=undefined;p.meleeCooldown=.5;return false;
   }
   return true;
  }
  /** A cop's BBALLBAT combo on the player (weapon.dat gives the nightstick that combo); its third move carries
   * FALL_3 in the combo's FLAGS and knocks the player down. */
  private stepNightstick(p:Pedestrian,visible:boolean,dt:number){
   // CTaskSimpleBeHit runs in the physical-response slot above the kill task: while the ped flinches it does not
   // fight, and the fight task it comes back to starts its combo afresh (he stands meanwhile).
   if(p.stagger>0){p.fight=undefined;return true;}
   return this.stepFight(p,'BBALLBAT',['cop_bat_1','cop_bat_2','cop_bat_3','cop_bat_g'],this.playerMeleeTarget(visible),dt,(stage,damage)=>{
    const from={x:p.actor.player.position.x,z:p.actor.player.position.z};
    const melee=this.catalog?.nightstick?.melee,fight={combo:'BBALLBAT',move:stage,group:melee?.file,hits:melee?.hits};
    // The group answers only a CEventDamage the player took (MakeGroupRespondToPlayerTakingDamage).
    // The cop's fight task is the source (CEventDamage::ComputeDamageAnim's combo branch), as a street ped's fists are.
    if(this.damagesPlayer(p,WEAPON.nightstick)&&this.sim.damagePlayer(npcPunchDamage(damage,p.attackMult),false,{weapon:WEAPON.nightstick,from,attackerHandle:p.collider.handle,fight,friendly:this.friendlyWithPlayer(p)})){
     this.defendPlayer(p);
     this.onMeleeHit?.({...this.sim.player.position},false);
    }
   });
  }
  private playerMeleeTarget(visible=true):NpcMeleeTarget{
   const ride=this.playerRide?.(),view=this.playerView?.(),{player}=this.sim;
   return {position:player.position,body:ride?.body??this.sim.playerBody,reachable:visible&&player.health>0&&this.playerOnFoot(),
    protectWantedPlayer:(this.law?.level??0)>0&&player.health>20,
    ped:ride?undefined:{actor:this.sim,view,down:this.sim.knockdown>0,gettingUp:this.sim.knockdown>0&&(view?.reactionName==='getup'||view?.reactionName==='getup_front')}};
  }
  /** A fist or a nightstick lands only on the ped's collision: a player shut inside a car, boat or aircraft has none
   * to reach (his capsule is off from the entry until he is set out). A bike's rider stays exposed. */
  private playerOnFoot(){return this.sim.playerCollider.isEnabled()&&this.sim.playerBody.isEnabled()||!!this.playerRide?.()?.bike;}
  /** A street ped's melee combo on the player or another ped: uses its held melee weapon's combo (knife, bat, golf
   * club, shovel, katana, dildo, flowers, chainsaw) when carrying one, otherwise its fist combo. */
  private stepBrawl(p:Pedestrian,foe:Pedestrian|undefined,dt:number){
   const target=foe?{position:foe.actor.player.position,body:foe.body,reachable:foe.health>0&&foe.collider.isEnabled()&&foe.body.isEnabled(),
    ped:{actor:foe.actor,view:foe.view,down:foe.down>0,gettingUp:foe.down>0&&foe.view.reactionName===getUpClip(foe.fallClip)}}:this.playerMeleeTarget();
   const heldMelee=!this.holdsGun(p)&&p.weapon?.melee&&p.weapon.info.baseCombo&&NATIVE_MELEE_COMBOS[p.weapon.info.baseCombo]?p.weapon:undefined;
   const fists=this.fists(p);
   const combo=heldMelee?heldMelee.info.baseCombo!:fists.combo;
   const clips:NpcMeleeClips=heldMelee?['wpn_melee_1','wpn_melee_2','wpn_melee_3','wpn_melee_g']:fists.clips;
   const weaponType=heldMelee?heldMelee.info.type:WEAPON.unarmed;
   return this.stepFight(p,combo,clips,target,dt,(stage,damage)=>{
    const q=p.actor.player.position,from={x:q.x,z:q.z};this.onThreat?.(p,{...q});
    const fight=heldMelee?{combo,move:stage,group:heldMelee.melee!.file,hits:heldMelee.melee!.hits}:{combo,move:stage,group:MELEE_SWING_CLIPS[combo].file,hits:this.fightingStyleHits.get(combo)};
    if(foe){this.strikeFoe(p,foe,fight,damage,weaponType);return;}
    if(this.damagesPlayer(p,weaponType)&&this.sim.damagePlayer(npcPunchDamage(damage,p.attackMult),false,{weapon:weaponType,from,attackerHandle:p.collider.handle,fight,friendly:this.friendlyWithPlayer(p)})){
     this.defendPlayer(p);
     this.onMeleeHit?.({...this.sim.player.position},false);
    }
   });
  }
  /** CTaskSimpleUseGun::RequirePistolWhip (TaskSimpleUseGun.cpp:193-227) for an NPC gunner: target alive, within 1
   * unit horizontally in front ±30°, head height between ped origin and ped origin + 1.5, and not floored. */
  private canNpcPistolWhip(p:Pedestrian,foe:Pedestrian|undefined){
   const state=p.actor.player,feet=state.position,rootHeight=feet.y+PED_ORIGIN_HEIGHT;
   if(foe){
    if(foe.health<=0||foe.down>0||!foe.body.isEnabled()||!foe.collider.isEnabled())return false;
    const q=foe.actor.player.position,dx=q.x-feet.x,dz=q.z-feet.z;
    if(dx*dx+dz*dz>=1)return false;
    const sin=Math.sin(state.heading),cos=Math.cos(state.heading),forward=dx*sin+dz*cos;
    if(forward<=0||Math.abs(dx*cos-dz*sin)>=forward/Math.sqrt(3))return false;
    foe.view.update(foe.actor,1);const head=foe.view.headPosition();
    return !!head&&head.y>rootHeight&&head.y<rootHeight+1.5;
   }
   if(this.sim.player.health<=0||this.sim.knockdown>0||!this.playerOnFoot()||!this.sim.playerCollider.isEnabled())return false;
   const q=this.sim.player.position,dx=q.x-feet.x,dz=q.z-feet.z;
   if(dx*dx+dz*dz>=1)return false;
   const sin=Math.sin(state.heading),cos=Math.cos(state.heading),forward=dx*sin+dz*cos;
   if(forward<=0||Math.abs(dx*cos-dz*sin)>=forward/Math.sqrt(3))return false;
   const head=this.playerView()?.headPosition();
   return head?head.y>rootHeight&&head.y<rootHeight+1.5:q.y+1.6>rootHeight&&q.y+1.6<rootHeight+1.5;
  }
  /** CTaskSimpleUseGun PISTOLWHIP execution (TaskSimpleUseGun.cpp:475-496): plays GUN_BUTT / GUN_BUTT_crouch, strikes
   * on frame 7 (NATIVE_PISTOL_WHIP_STAGE), and turns toward the target without firing a round. */
  private stepNpcPistolWhip(p:Pedestrian,dt:number){
   const whip=p.pistolWhip;if(!whip)return false;
   if(p.health<=0||p.down>0||p.view.gettingHit){p.pistolWhip=undefined;return false;}
   p.view.setWeaponAim();p.view.setWeaponPose();
   const foe=whip.target&&whip.target.health>0&&this.people.includes(whip.target)?whip.target:undefined;
   if(whip.target&&!foe){p.pistolWhip=undefined;return false;}
   const targetPos=foe?foe.actor.player.position:this.sim.player.position;
   const state=p.actor.player,dx=targetPos.x-state.position.x,dz=targetPos.z-state.position.z;
   if(dx||dz)state.heading=turnToward(state.heading,Math.atan2(dx,dz),dt,p.headingChange);
   whip.time+=dt;
   if(!whip.struck&&whip.time>=NATIVE_PISTOL_WHIP_STAGE.hit){
    whip.struck=true;
    const dist=Math.hypot(dx,targetPos.y-state.position.y,dz),reach=1.6+NATIVE_PISTOL_WHIP_STAGE.radius;
    if(dist<=reach&&inStrikeCone(dx,dz,Math.sin(state.heading),Math.cos(state.heading))){
     const weaponType=p.weapon?.info.type??WEAPON.pistol,damage=NATIVE_PISTOL_WHIP_STAGE.damage;
     const fight={combo:'UNARMED',move:1 as NpcMeleeMove,group:undefined,hits:undefined};
     if(foe)this.strikeFoe(p,foe,fight,damage,weaponType);
     else if(this.playerOnFoot()&&this.damagesPlayer(p,weaponType)&&this.sim.damagePlayer(npcPunchDamage(damage,p.attackMult),false,{weapon:weaponType,from:{x:state.position.x,z:state.position.z},attackerHandle:p.collider.handle,fight,friendly:this.friendlyWithPlayer(p)})){
      this.defendPlayer(p);this.onMeleeHit?.({...this.sim.player.position},false);
     }
    }
   }
   if(whip.time>=whip.duration)p.pistolWhip=undefined;
   return true;
  }
  /** The fist combo on a car. CTaskSimpleFight::FightHitCar is unreversed, so a strike that lands does the move's
   * melee.dat damage, times the ped's attack strength, to the car as melee damage, at `face` (the nearest point of the
   * car's collision). */
  private stepCarBrawl(p:Pedestrian,vehicle:number,face:{x:number;z:number},dt:number){
   const car=this.resolveScriptVehicle?.(vehicle)?.entity();if(!destroyCarTargetActive(car))return;
   const q=p.actor.player.position,fists=this.fists(p);
   this.stepFight(p,fists.combo,fists.clips,{position:{...face,y:q.y},body:car.car.body,reachable:true},dt,(_stage,damage)=>{
    car.damage(npcPunchDamage(damage,p.attackMult),undefined,false,undefined,{kind:'melee',weapon:WEAPON.unarmed,byPlayer:false,by:{ped:p}});
    this.onMeleeHit?.({x:face.x,y:q.y+PED_ORIGIN_HEIGHT,z:face.z},false);
   });
  }
  /** CTaskSimpleArrestPed::StartAnim on the cop. Only an on-foot suspect has a fall task to extend. */
  private arrestPlayer(p:Pedestrian,seated=false,scripted=false){
   // ProcessPed swaps a melee weapon for the pistol before the clip.
   p.arrest=1;p.fight=undefined;p.copWeapon='pistol';p.view.playReaction('arrestgun');
   p.view.holdReaction();
   if(!seated){
    this.sim.knockdown=Math.max(this.sim.knockdown,ARREST_DOWN_TIME+this.sim.knockdownGetUp);
    this.playerView()?.holdReaction();
   }
   this.law?.arrest(scripted);
  }
  playerCarEntry?:CarEntry;
  private carArrest?:CarArrestTask;
  get carArrestState(){
   const task=this.carArrest;
   return task&&{officer:task.cop.id,side:task.side,phase:task.phase,clip:task.clip?.key};
  }
  private clearCarArrest(){
   clearArrestDoorClip(this.carArrest);
   this.carArrest=undefined;
  }
  /** CTaskComplexArrestPed's open-door subtask, using the same car-space door and IFP as player entry. */
  private stepCarArrest(p:Pedestrian,dt:number,cars:Iterable<WorldCar>,visible:boolean,distance:number){
   const entry=this.playerCarEntry,car=entry?.car;
   if(!entry||!car?.occupied||car.disposed||car.wrecked||p.air||p.stagger>0||p.drowning||!arrestOpensDriverDoor(car.car.body.rotation())){
    if(this.carArrest?.cop===p)this.clearCarArrest();
    return;
   }
   const idle={dx:0,dz:0,speed:0};
   if(!entry.seated){
    if(this.carArrest?.cop===p)this.clearCarArrest();
    // WAIT_UNTIL_PED_OUT_CAR, not a second door task on a suspect who's already leaving.
    if(distance<5&&entry.phase!=='draggedOut')return idle;
    return;
   }
   let task=this.carArrest;
   if(task&&task.cop!==p)return;
   if(!task){
    if(!visible||distance>50||car.speed2D()>COP_DOOR_SPEED_LIMIT||!entry.doorPoint(car,'left'))return;
    task=this.carArrest={cop:p,car,side:'left',phase:'approach',age:0,time:0};
    p.walkRound=undefined;p.seekRoute=undefined;
   }
   const step=this.advanceCarArrestDoor(task,dt,cars,distance);
   if(step==='reset'){this.clearCarArrest();return;}
   if(step==='arrest'){
    this.clearCarArrest();
    const target=this.sim.player.position,state=p.actor.player,q=state.position;
    state.heading=Math.atan2(target.x-q.x,target.z-q.z);
    this.arrestPlayer(p,true);
    return idle;
   }
   return step;
  }
  private advanceCarArrestDoor(task:CarArrestTask,dt:number,cars:Iterable<WorldCar>,distance:number):{dx:number;dz:number;speed:number}|'arrest'|'reset'|undefined{
   const {cop:p,car}=task,entry=this.playerCarEntry!;
   const idle={dx:0,dz:0,speed:0};
   if(task.phase==='failed')return;
   const setPhase=(phase:CarArrestTask['phase'])=>{
    clearArrestDoorClip(task);
    task.phase=phase;task.time=0;
    task.clip=phase==='approach'||phase==='failed'?undefined:entry.outsideDoorClip(car,task.side,phase);
    if(task.clip){p.view.installReactions({[task.clip.key]:task.clip.clip});p.view.playReaction(task.clip.key);}
   };
   if((task.age+=dt)>CAR_DOOR_SEEK_SECONDS||distance>50){setPhase('failed');return;}
   const notPed=(c:RAPIER.Collider)=>!this.people.some(person=>person.collider.handle===c.handle);
   let room=entry.room(car,task.side,false,notPed);
   if(!room){
    const other=task.side==='left'?'right':'left';
    if(entry.room(car,other,false,notPed)){task.side=other;setPhase('approach');room=true;}
    else if(task.side==='right'){setPhase('failed');return;}
    else if(task.phase!=='approach')setPhase('approach');
   }
   const local=entry.doorPoint(car,task.side);if(!local){setPhase('failed');return;}
   const point=car.worldPoint(local),state=p.actor.player,q=state.position;
   const gap=Math.hypot(point.x-q.x,point.z-q.z),level=Math.abs(point.y-q.y-PED_ORIGIN_HEIGHT)<=ARREST_HEIGHT;
   const door=task.side==='left'?DOOR.leftFront:DOOR.rightFront;
   const beginOpening=():typeof idle|'arrest'|'reset'|undefined=>{
    if(car.speed2D()>COP_DOOR_SPEED_LIMIT)return 'reset';
    if(car.doorFullyOpen(door)||!car.car.doorPosition(door))return 'arrest';
    if(car.locked){setPhase('locked');return idle;}
    if(car.animGroup.special&VEHICLE_ANIM_SPECIAL.noOpenDoor){car.setDoorOpen(door);car.openDoor(door,1);return 'arrest';}
    setPhase('open');
    if(!task.clip){setPhase('failed');return;}
    return idle;
   };
   p.fight=undefined;
   if(task.phase!=='approach'&&(!level||gap>2*ENTER_CAR_DOOR_RADIUS))setPhase('approach');
   if(task.phase==='approach'){
    if(gap<=ENTER_CAR_DOOR_RADIUS&&level){
     if(!room)return idle;
     p.walkRound=undefined;state.heading=car.heading();setPhase('align');
     return task.clip?idle:beginOpening();
    }
    if(gap>10||!level)return {...this.seekStep(p,point,dt),speed:p.runSpeed};
    const move=this.roundCars(p,point,cars);
    return {dx:move.x,dz:move.z,speed:gap<ENTER_CAR_SLOW_DOWN_DISTANCE?p.walkSpeed:p.runSpeed};
   }
   task.time+=dt;
   if(task.phase==='open'&&task.clip)car.animatePedDoor(door,'open',task.time,task.clip.group,level=>this.emitDoorSound(p,level));
   if(task.time<(task.clip?.clip.duration??0))return idle;
   if(task.phase==='align')return beginOpening();
   if(task.phase==='locked'){setPhase('failed');return;}
   car.openDoor(door,1);
   return car.speed2D()>COP_DOOR_SPEED_LIMIT?'reset':'arrest';
  }
  /** CTaskComplexArrestPed drives ordinary combat until there is a fall or a car-door task. */
  private stepScriptArrest(p:Pedestrian,order:ScriptArrestOrder,dt:number,cars:Iterable<WorldCar>){
   const idle={dx:0,dz:0,speed:0};
   const target=this.resolveScriptPed?.(order.target),rider=this.resolveScriptArrestRider?.(order.target);
   const q=p.actor.player.position,isPlayer=target==='player',suspect=target&&target!=='player'?target:undefined;
   const playerCar=isPlayer&&this.playerCarEntry?.seated?this.playerCarEntry.car:undefined;
   const car=rider?.car??playerCar,at=car?.car.body.translation()??(isPlayer?this.sim.player.position:suspect?.actor.player.position);
   if(!at||rider?.gone||car?.disposed||(isPlayer?this.sim.player.health:rider?.health??suspect?.health??0)<=0){
    clearScriptArrest(p);this.startNextOrder(p);return idle;
   }
   const dx=at.x-q.x,dz=at.z-q.z,distance=Math.hypot(dx,dz);
   if(order.arrest){
    p.actor.player.heading=Math.atan2(dx,dz);
    return idle;
   }
   const stopCombat=()=>{p.retaliate=0;p.foe=undefined;p.fight=undefined;p.walkRound=undefined;};
   const arrest=()=>{
    stopCombat();
    p.actor.player.heading=Math.atan2(dx,dz);
    if((p.weaponType??WEAPON.unarmed)<=WEAPON_LAST_MELEE)this.giveWeapon(p,WEAPON.pistol,10);
    // CTaskSimpleArrestPed::ProcessPed (iOS 0x100429F74) retains the task even after the animation callback.
    order.arrest={rider};
    if(isPlayer)this.arrestPlayer(p,!!car,true);
    else{
     p.view.playReaction('arrestgun',Infinity);
     if(rider){rider.arrested=true;if(rider.seat==='driver')rider.car.scriptArrestedDriver=rider;}
     if(suspect){suspect.arrested=true;suspect.down=Math.max(suspect.down,ARREST_DOWN_TIME);suspect.view.holdReaction();}
    }
    return idle;
   };
   if(isPlayer?this.law?.arrested:rider?.arrested||suspect?.arrested){
    stopCombat();return distance>4?{...this.seekStep(p,at,dt),speed:p.runSpeed}:idle;
   }
   if(car){
    stopCombat();
    if(!this.playerCarEntry||car.wrecked||!arrestOpensDriverDoor(car.car.body.rotation())){
     clearArrestDoorClip(order.door);order.door=undefined;
     return idle;
    }
    if(order.door?.car!==car){
     clearArrestDoorClip(order.door);
     order.door={cop:p,car,side:'left',phase:'approach',age:0,time:0};
     p.seekRoute=undefined;
    }
    const step=this.advanceCarArrestDoor(order.door,dt,cars,distance);
    if(step==='reset'||step==='arrest'){
     clearArrestDoorClip(order.door);order.door=undefined;
     if(step==='arrest')return arrest();
    }
    return typeof step==='object'?step:idle;
   }
   if(order.door){clearArrestDoorClip(order.door);order.door=undefined;}
   const falling=isPlayer?this.playerCanBeArrestedOnFoot():!!suspect&&this.fallRefusesDamage(suspect);
   if(falling){
    if(copCanArrest({cop:q,suspect:at,suspectFalling:true,up:'y'}))return arrest();
    stopCombat();return {...this.seekStep(p,at,dt),speed:p.runSpeed};
   }
   p.foe=suspect;p.retaliate=Math.max(p.retaliate,1);
   return idle;
  }
  /** The evasive-dive task shares the fall timer but is not FallAndGetUp. */
  private playerCanBeArrestedOnFoot(){
   return this.sim.knockdown>this.sim.knockdownGetUp&&!this.playerEvasiveDive?.();
  }
  /** LineOfSightClearForAttack toward the player or, given `foe`, toward that ped. */
  private spotTarget(p:Pedestrian,target:{x:number;y:number;z:number},cars:Iterable<WorldCar>,foe?:Pedestrian,vehicleBody?:RAPIER.RigidBody){
   const state=p.actor.player,eye={...state.position,y:state.position.y+1.3},aim={...target,y:target.y+1},offset=new Vector3(aim.x-eye.x,aim.y-eye.y,aim.z-eye.z),distance=offset.length();
   // LineOfSightClearForAttack passes peds=false: bystanders do not block the line.
   const bodies=this.bodyHandles;
   const hit=distance>0?this.sim.world.castRay(
    new RAPIER.Ray(eye,offset.clone().normalize()),distance+.5,true,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,p.collider,p.body,c=>{
     const body=c.parent();
     return !body||!bodies.has(body.handle);
    }):null;
   let targetBody=vehicleBody;
   if(!targetBody&&!foe){
    targetBody=this.playerRide?.()?.body;
    if(!targetBody){
     for(const car of cars){
      if(!car.occupied)continue;
      targetBody=car.car.body;
      break;
     }
    }
   }
   // Bystander filtering skips the foe's collider, and seated players disable their own collider. A ray through a
   // gap in the target vehicle, such as a car window, can reach them without hitting the body.
   const unobstructed=!hit||hit.timeOfImpact>=distance;
   const visible=targetBody?unobstructed||hit.collider.parent()?.handle===targetBody.handle:
    foe?unobstructed:hit?.collider.handle===this.sim.playerCollider.handle;
   return {eye,aim,offset,distance,visible};
  }
  /** Whether the point a shooter aims at is the player on the move (running, or in a moving vehicle). */
  /** A gun's target when it is the player (aimed within 3 units of him): his speed (|m_vecMoveSpeed|, units a frame) and
   * TargetWeaponRangeMultiplier (3 in a vehicle that is not a bike). */
  private playerTargetAt(aim:{x:number;y:number;z:number}){
   const p=this.sim.player.position;
   if(Math.hypot(aim.x-p.x,aim.z-p.z)>3)return undefined;
   const ride=this.playerRide?.(),onFoot=this.playerOnFoot();
   const v=ride?ride.body.linvel():undefined,speed=v?Math.hypot(v.x,v.y,v.z)/50:onFoot?this.sim.player.speed/50:this.playerVehicleSpeed?.()??0;
   return {speed,rangeMultiplier:onFoot?1:3};
  }
  /** CTaskSimpleUseGun::AimGun for a ped: an AIMWITHARM weapon (the pistols, the Uzi, the Tec-9) points the arm at the
   * target by IK (PointArm), the fire clip giving only the recoil; the rest turn the torso (PointGunInDirection).
   * Without the arm the one-handed guns were held as their clip leaves them, straight up beside the head. */
  private aimGun(p:Pedestrian,offset:Vector3,aim:{x:number;y:number;z:number}){
   const info=p.weapon?.info,arm=!!info&&hasWeaponFlag(info,WEAPON_FLAG.aimWithArm)&&!p.actor.player.crouched;
   p.view.setWeaponAim(offset.clone().normalize(),false,arm,new Vector3(aim.x,aim.y,aim.z));
  }
  /** CTaskComplexSeekEntity on foot beyond its go-straight distance: CTaskComplexFollowNodeRoute toward `target`, round
   * what is in between by the pedestrian nodes (planNodeRoute). SetTarget replans when the target moves (here past
   * two units, or each second, the seek's scan), and the last point reached short of the target plans the next stretch.
   * The step's direction is the route's and its length the distance to the target itself, so the chase's stop
   * distances still measure to what it seeks. */
  private seekStep(p:Pedestrian,target:{x:number;y:number;z:number},dt:number,{keepWaypointDistance=false,keepUnchangedRoute=false,liveFinalPoint=false}={}){
   const q=p.actor.player.position,distance=Math.hypot(target.x-q.x,target.z-q.z);
   let r=p.seekRoute;
   // After a replan the walk resumes at the node it was heading for, when the new route holds it (m_CurrPtIdx).
   const area=p.areaCode??this.visibleArea?.()??0;
   const replan=(old:typeof r)=>{
    const plan=this.planNodeRoute(p,target,{currentNode:old?.nodes[old.at]});
    // The outdoor seek can round off a corner by a unit. Inside a room
    // that skips the doorway and sends the follower into the jamb.
    const radius=plan.pointRadius===INTERIOR_ROUTE_POINT_RADIUS?plan.pointRadius:1;
    return {area,feetY:q.y,radius,points:plan.points,nodes:plan.nodes,lastIsTarget:plan.lastIsTarget,at:plan.resumeAt,target:{...target},age:0};
   };
   const shift=r?Math.hypot(r.target.x-target.x,r.target.z-target.z):0;
   // The formation seek's SetTarget keeps its route when the target hasn't moved; ignore capsule jitter.
   // A newly placed ped may still be settling onto the floor. A route
   // sampled on another floor is invalid even when the leader stood still.
   const floorChanged=r&&(r.area!==area||area!==0&&(Math.abs(q.y-r.feetY)>.3||Math.abs(r.target.y-target.y)>.3));
   if(!r||floorChanged||shift>2||(r.age+=dt)>1&&(!keepUnchangedRoute||shift>.05||Math.abs(r.target.y-target.y)>.05)){
    r=p.seekRoute=replan(floorChanged?undefined:r);
   }
   // A short outdoor seek can have no path nodes between the follower
   // and its slot. If the direct leg stalls, try one grounded detour per
   // route. A stationary leader must not force the same blocked leg forever.
   if(keepWaypointDistance&&keepUnchangedRoute&&area===0&&!r.detourTried&&!r.nodes.length&&distance<=16){
    const prev=r.progress;
    if(!prev||Math.hypot(q.x-prev.x,q.z-prev.z)>.4)r.progress={x:q.x,z:q.z,age:r.age};
    else if(r.age-prev.age>.7){
     r.detourTried=true;
     const points=this.localPedRoute(q,target,160);
     if(points){r.points=points;r.at=0;r.radius=INTERIOR_ROUTE_POINT_RADIUS;r.lastIsTarget=true;}
    }
   }
   while(r.at<r.points.length-1&&Math.hypot(r.points[r.at].x-q.x,r.points[r.at].z-q.z)<r.radius)r.at++;
   if(r.at===r.points.length-1&&!r.lastIsTarget&&Math.hypot(r.points[r.at].x-q.x,r.points[r.at].z-q.z)<r.radius){r=p.seekRoute=replan(r);}
   const w=liveFinalPoint&&r.lastIsTarget&&r.at===r.points.length-1?target:r.points[r.at]??target;
   const dx=w.x-q.x,dz=w.z-q.z,l=Math.hypot(dx,dz);
   if(keepWaypointDistance)return {dx,dz};
   return l>1e-3?{dx:dx/l*distance,dz:dz/l*distance}:{dx:target.x-q.x,dz:target.z-q.z};
  }
  private damageOtherVehicle(collider:RAPIER.Collider,amount:number,weapon:number,shooter:Pedestrian){
   const body=collider.parent(),target=body&&this.otherVehicleForBody?.(body.handle);if(!target||target.disposed)return false;
   target.damage(amount,collider.handle,false,undefined,{weapon,byPlayer:false,by:{ped:shooter}});return true;
  }
  /** Muzzle-ray firing sequence with reloads, flashes, crouched clips, projectile launchers and dispersion. */
  private stepPedGun(p:Pedestrian,weapon:NonNullable<Pedestrian['weapon']>,eye:{x:number;y:number;z:number},aim:{x:number;y:number;z:number},cars:Iterable<WorldCar>,dt:number,engaged:boolean,command?:{shotsLeft:number},renewBurst=false){
   const state=p.actor.player,gun=p.gunState!;
   const crouched=state.crouched&&hasWeaponFlag(weapon.info,WEAPON_FLAG.crouchFire);
   const loop=crouched?weapon.info.loop2:weapon.info.loop;
   const fireClip=crouched&&p.view.hasReaction('police_crouch_fire')?'police_crouch_fire':'police_fire';
   const reloadClip=crouched&&p.view.hasReaction('police_crouch_reload')?'police_crouch_reload':'police_reload';
   // A weapon a script handed over runs out: CWeapon::m_TotalAmmo falls a round at a time and an empty one
   // stops the ped firing. A ped the browser armed itself has no count and keeps going.
   // The physical hit takes over from gun control. The weapon still updates its reload timer.
   if(p.view.gettingHit||p.pistolWhip||p.totalAmmo!==undefined&&p.totalAmmo<=0)engaged=false;
   if(gun.reload>0)p.view.setWeaponAim();
   const wasActive=gun.active,oldTime=gun.time,oldReload=gun.reload;
   const fire=command?stepNpcCommandBurst(gun,command,weapon.info,weapon.reloadSeconds,dt,engaged,renewBurst,crouched):
    stepNpcGun(gun,weapon.info,weapon.reloadSeconds,dt,engaged,{rate:p.shootingRate??40},crouched);
   // CTaskSimpleUseGun::ProcessFireAnim: only start/loop the fire clip while actively firing a burst; let the final
   // shot's recoil play to loop.end, after which setWeaponPose holds the steady aim frame at loop.start during pauses.
   if(gun.reload>oldReload&&p.view.hasReaction(reloadClip))p.view.playReaction(reloadClip,weapon.reloadSeconds,true);
   else if(gun.active&&(!wasActive||gun.time<oldTime)){p.aimPoint={...aim};p.view.playReaction(fireClip,loop.end,false,!wasActive?0:loop.start);}
   else if(!gun.active&&!engaged&&gun.reload<=0&&(p.view.reactionName==='police_fire'||p.view.reactionName==='police_crouch_fire'))p.view.clearReaction();
   if(fire){
    // CWeapon::Fire counts a ped's rounds only under 25,000; a ped given more never runs out.
    if(weapon.info.fire!=='camera'&&p.totalAmmo!==undefined&&p.totalAmmo<25000)p.totalAmmo=Math.max(0,p.totalAmmo-1);
    if(p.gunFight)p.gunFight.lastAttack=this.clock;
    p.view.update(p.actor,1);
    const muzzleNode=p.gun?.root.getObjectByName('gunflash')??p.view.hand(),muzzle=muzzleNode?p.view.nodePosition(muzzleNode):new Vector3(eye.x,eye.y,eye.z);
    // TakePhotograph plays the flash even outside the player's camera mode. The NPC photo does not fire a bullet.
    if(weapon.info.fire==='camera'){this.onCameraFlash?.(muzzle);return;}
    // CWeapon::FireAreaEffect for a ped's spray can, extinguisher or flamethrower: a CShotInfo cloud toward the aim, which
    // CShotInfo::Update carries on (a spray can's paints the tags it reaches: Sweet's demonstration in SWEET1). They are no
    // instant-hit line.
    if(weapon.info.fire==='area'){p.flash=.06;this.onAreaShot?.(weapon.info.type,{x:muzzle.x,y:muzzle.y,z:muzzle.z},{x:aim.x,y:aim.y,z:aim.z},p.collider.handle);}
    // CWeapon::FireProjectile for NPC rocket launchers (CHEAT_EVERYONE_ARMED, CHEAT_ROCKET_MAYHEM, scripts).
    else if(weapon.info.fire==='projectile'){
     const playerTarget=this.playerTargetAt(aim),endPoint=npcShotEnd(muzzle,aim,weapon.info,p.gunAccuracy,{targetIsPlayer:!!playerTarget,targetSpeed:playerTarget?.speed,rangeMultiplier:playerTarget?.rangeMultiplier});
     const direction=new Vector3(endPoint.x,endPoint.y,endPoint.z).sub(muzzle).normalize();
     p.flash=.06;
     this.onProjectileShot?.(weapon.info.type,{x:muzzle.x,y:muzzle.y,z:muzzle.z},{x:direction.x,y:direction.y,z:direction.z},p.body.handle);
     this.gunShot({...state.position,y:state.position.y+1},false,p.id,endPoint);
    }else{
    // CWeapon::FireInstantHit for a ped: the line to the target, on to the weapon's range, its end moved by the
    // ped's inaccuracy (npcShotEnd).
    const playerTarget=this.playerTargetAt(aim),endPoint=npcShotEnd(muzzle,aim,weapon.info,p.gunAccuracy,{targetIsPlayer:!!playerTarget,targetSpeed:playerTarget?.speed,rangeMultiplier:playerTarget?.rangeMultiplier});
    const direction=new Vector3(endPoint.x,endPoint.y,endPoint.z).sub(muzzle),lineLength=direction.length();direction.divideScalar(lineLength||1);
    const shot=this.bulletLine(muzzle,direction,lineLength,{isShootThrough:this.isShootThrough,excludeCollider:p.collider,excludeBody:p.body});
    // FireInstantHit includes car tyres for every shooter: a wheel sphere before the hit takes the round.
    const reach=shot?.timeOfImpact??lineLength,tyre=bulletTyreHit(cars,muzzle,direction,reach);
    const hitPlayer=(damage:number,type:number,piece:number)=>{if(!this.damagesPlayer(p,type))return false;const accepted=this.sim.damagePlayer(damage,false,{weapon:type,from:{x:muzzle.x,z:muzzle.z},attackerHandle:p.collider.handle,piece,friendly:this.friendlyWithPlayer(p)});this.defendPlayer(p);return accepted;};
    const seated=this.seatedShot?.(muzzle,direction,lineLength,p.body,shot?.collider.parent(),{distance:tyre?.t??reach,tyre:!!tyre,playerHit:hitPlayer,shooter:p});
    const end=muzzle.clone().addScaledVector(direction,seated?.t??tyre?.t??reach);p.flash=.06;
    // SetUpPelletCol (iOS 0x100499000): a shotgun's pellet lines (eight for the SPAS 12, fifteen otherwise) spread with
    // the distance to what the first line hit, and every pellet on that same victim adds the weapon's damage.
    let pellets=1;
    if((shot&&!tyre&&!seated||seated?.direct)&&SHOTGUN_TYPES.has(weapon.info.type)){
     const depth=Math.max(.05,(seated?.t??reach)*(.05/weapon.info.accuracy)*1.3),right=new Vector3(-direction.z,0,direction.x).normalize(),up=new Vector3().crossVectors(right,direction).normalize();
     for(let i=1;i<shotgunPelletCount(weapon.info.type);i++){
      const o=shotgunPelletOffset(depth),target=end.clone().addScaledVector(right,o.across).addScaledVector(up,o.up);
      const dir=target.sub(muzzle),length=dir.length();dir.divideScalar(length||1);
      const pellet=this.bulletLine(muzzle,dir,length+.5,{isShootThrough:this.isShootThrough,excludeCollider:p.collider,excludeBody:p.body});
      if(seated?.direct){
       const stop=pellet?.timeOfImpact??length+.5,pelletTyre=bulletTyreHit(cars,muzzle,dir,stop),rider=this.seatedShot?.(muzzle,dir,length+.5,p.body,pellet?.collider.parent(),{distance:pelletTyre?.t??stop,tyre:!!pelletTyre,shooter:p});
       if(rider?.direct&&rider.victim===seated.victim)pellets++;
      }else if(pellet?.collider.handle===shot?.collider.handle)pellets++;
     }
    }
    const shotDamage=weapon.info.damage*pellets;
    this.onShot?.(muzzle,end,weapon.info.type,!!shot||!!tyre||!!seated,{id:`ped:${p.id}`,position:()=>p.health>0||this.people.includes(p)?{...p.actor.player.position,y:p.actor.player.position.y+1}:undefined});this.gunShot({...state.position,y:state.position.y+1},false,p.id,end);
    const finish=shot&&!tyre&&!seated?this.prepareBulletImpact?.(shot,end,weapon.info.type,direction,p):undefined;let accepted=false;
    if(seated)seated.hit(seated.direct?shotDamage:weapon.info.damage,weapon.info.type);
    else if(tyre)tyre.car.burstTyre(tyre.wheel,true,'ped');
    else if(shot?.collider.handle===this.sim.playerCollider.handle)accepted=hitPlayer(shotDamage,weapon.info.type,shot.pedPiece??pedPieceAt(this.sim.player.position,this.sim.player.heading,end));
    else if(shot){const car=[...cars].find(c=>shot.collider.parent()?.handle===c.car.body.handle);if(car){pushShotVehicle(car,shot.normal,end,weapon.info.type);if(!car.onlyDamagedByPlayer){car.damage(shotDamage,undefined,false,undefined,{weapon:weapon.info.type,byPlayer:false,by:{ped:p}});
     // InflictDamage's random tyre burst: (rand() & 0x7f) under the weapon's chance.
     const chance=aiTyreBurstChance(weapon.info.type);if(chance&&!car.wrecked&&Math.floor(Math.random()*128)<chance)car.burstTyreAt(end);}}else if(!this.damageOtherVehicle(shot.collider,shotDamage,weapon.info.type,p)){const victim=this.people.find(other=>other.collider.handle===shot.collider.handle);if(victim)accepted=this.applyNpcBullet(victim,shotDamage,weapon.info.type,{x:direction.x,z:direction.z},end,shot.pedPiece,p);}}
    finish?.(accepted);
    }
   }
  }
  /** CWanted::SetPursuitCop's persistent foot-pursuit roster. Cops still in cars are not counted here. */
  private pursuers=new Set<Pedestrian>();
  private activePursuitArrest(p:Pedestrian){return this.pursuers.has(p)||!!p.retainedPursuitArrest;}
  private formerPursuitCar(p:Pedestrian){
   const car=p.lastVehicle;
   return car&&'boundRadius' in car&&!car.disposed&&car.body.isValid()?car:undefined;
  }
  private updateDisplacedArrest(p:Pedestrian){
   const car=this.formerPursuitCar(p);
   if(!car){p.retainedPursuitArrest=undefined;return;}
   const point=car.body.translation(),a=p.actor.player.position;
   if((point.x-a.x)**2+(point.y-a.y)**2+(point.z-a.z)**2>25){p.retainedPursuitArrest=true;return;}
   // The five-unit gate is 3D; the seek itself ends at the car's planar bound radius plus one.
   p.retainedPursuitArrest=undefined;p.seekRoute=undefined;
   p.pursuitCarSeek={car,point:{...point},seconds:50,refresh:0};
  }
  /** CWanted::CanCopJoinPursuit tests a copy; sensing gunfire must not modify the live roster. */
  private canJoinPursuit(p:Pedestrian){
   if(p.cullZoneGuard)return false;
   const wanted=this.law?.native,capacity=wanted?.maxCopsInPursuit??0;
   if(!capacity||wanted?.backOff)return false;
   if(this.pursuers.size<capacity)return true;
   const player=this.sim.player.position;
   const distanceSq=(cop:Pedestrian)=>{const q=cop.actor.player.position;return (q.x-player.x)**2+(q.y-player.y)**2+(q.z-player.z)**2;};
   const threshold=Math.max(1,distanceSq(p));
   let occupied=this.pursuers.size;
   for(const cop of this.pursuers)if(cop.health<=0||distanceSq(cop)>threshold){if(--occupied<capacity)return true;}
   return false;
  }
  private stepPursuitRoster(){
   const law=this.law,pl=this.sim.player.position;
   const noPolice=!!this.noPoliceZone?.();
   const released=new Set<Pedestrian>();
    const retry=(cop:Pedestrian)=>{cop.pursuitRetry=this.clock+3;};
   for(const p of this.people){
    if(p.retainedPursuitArrest||p.pursuitCarSeek){
     const car=this.formerPursuitCar(p);
     if(!car||p.retainedPursuitArrest&&(!law?.level||law.native.backOff)||p.health<=0||this.sim.player.health<=0
      ||p.goTo||p.chase||this.hasScriptTask(p)||this.fleeingVehicleFire(p)||p.pursuitCarSeek&&p.pursuitCarSeek.car!==car){
      p.retainedPursuitArrest=undefined;
      if(p.pursuitCarSeek)this.clearPursuitCarSeek(p);else retry(p);
     }else if(p.retainedPursuitArrest)this.updateDisplacedArrest(p);
    }
    if(p.cullZoneGuard&&(!noPolice||p.health<=0)){
     p.cullZoneGuard=undefined;
     this.pursuers.delete(p);
     released.add(p);
    }else if(noPolice&&!p.crew?.roadblock&&p.health>0&&p.pursuitHitObstacle&&this.activePursuitArrest(p)){
     this.pursuers.delete(p);
     p.retainedPursuitArrest=undefined;
     p.cullZoneGuard=true;
     p.copWeapon='pistol';
    }
    p.pursuitHitObstacle=undefined;
   }
   if(!law?.level||law.native.backOff){
    if(law&&!law.level)for(const p of this.pursuers)retry(p);
    this.pursuers.clear();return;
   }
   // SetPursuit imposes the speed test only at task creation; PersistPursuit does not.
   const vehicle=this.playerVehicleVelocity?.(),speedSq=vehicle?((vehicle.x/50)**2+(vehicle.y/50)**2+(vehicle.z/50)**2):0;
   const cops=new Map<Pedestrian,number>();
   for(const p of this.people){
    if(!p.officer||p.health<=0||p.goTo||p.chase||p.cullZoneGuard||p.retainedPursuitArrest||p.pursuitCarSeek||released.has(p)||this.fleeingVehicleFire(p)||p.order?.kind==='killPed'&&(p.order.exitAmbush||p.crew?.roadblock))continue;
    const q=p.actor.player.position;
    cops.set(p,(q.x-pl.x)**2+(q.y-pl.y)**2+(q.z-pl.z)**2);
   }
   updatePursuitRoster(this.pursuers,cops,law.native.maxCopsInPursuit,(p,distSq)=>{
    if((p.pursuitRetry??0)>this.clock)return false;
    if(vehicle&&distSq*speedSq>=16){retry(p);return false;}
    return true;
   },p=>{
    retry(p);
    // GetNextSubTaskType leaves ARREST_PED active while the former vehicle is beyond five units.
    if(!p.crew?.roadblock&&!this.hasScriptTask(p))this.updateDisplacedArrest(p);
   });
  }
  /** The player's vehicle's velocity (renderer frame, m/s) while he drives one, for the pursuit's speed test. */
  playerVehicleVelocity?:()=>{x:number;y:number;z:number}|undefined;
  /** Whether this 60 Hz step starts one of the game's 30 fps frames: the rolls natives make once a frame, unscaled by
   * the timestep (look-ats, gang chatter, stare talk, on-fire screams), only roll then. */
  private frameClock=0;private frameDue=true;private stepDt=1/60;
  /** Renderer axes, units per second. Replace momentum instead of stacking an impulse
   * every time a script updates the descent. The controller still owns collision and landing. */
  setScriptVelocity(p:Pedestrian,v:{x:number;y:number;z:number}){
   if(![v.x,v.y,v.z].every(Number.isFinite))throw Error('Invalid pedestrian velocity.');
   p.scriptVelocity={...v};
   if(v.y!==0||p.air){
    p.impulse={x:0,z:0};p.landing=undefined;
    p.air={vz:v.y,minVz:Math.min(0,v.y),seconds:p.air?.seconds??0,clip:p.air?.clip,
     h:{x:v.x,z:v.z},invalidClimb:true};
   }else p.impulse={x:v.x,z:v.z};
  }
  /** CPhysical::m_vecMoveSpeed of a ped on foot, from its last step's travel: renderer axes, units a second. */
  velocityOf(p:Pedestrian){if(p.scriptVelocity)return {...p.scriptVelocity};const s=p.actor.player,dt=this.stepDt;return {x:(s.position.x-s.previous.x)/dt,y:(s.position.y-s.previous.y)/dt,z:(s.position.z-s.previous.z)/dt};}
  beforeStep(dt:number,cars:Iterable<WorldCar>){
   if(dt>0)this.stepDt=dt;
   const area=this.visibleArea?.();
   for(const p of this.people){
    if(p.networkControlled){p.body.setEnabled(true);p.outsideArea=false;continue;}
    const outside=!this.inVisibleArea(p,area);
    // A waiting or frozen ped can skip the rest of its update. Keep the
    // physics body in the active scene only, without changing task ownership.
    if(outside!==!!p.outsideArea){
     p.body.setEnabled(!outside);
     p.outsideArea=outside;
     p.actor.player.previous={...p.actor.player.position};
    }
   }
   this.frameClock+=dt;this.frameDue=this.frameClock>=1/30;if(this.frameDue){this.frameClock-=1/30;this.deliverSeenPanickedPeds();this.stepPedScanners(cars);}
   this.stepPursuitRoster();
   if(this.carArrest){
    const {cop,car}=this.carArrest;
    if(!this.activePursuitArrest(cop)||cop.down>0||this.playerCarEntry?.car!==car||!car.occupied||this.law?.arrested||this.sim.player.health<=0)this.clearCarArrest();
   }
   const carBodies=new Set<number>();for(const car of cars)carBodies.add(car.car.body.handle);
   const notCarCollider=(c:RAPIER.Collider)=>{const b=c.parent();return !b||!carBodies.has(b.handle);};
   this.clock+=dt;
   this.stepPlayerLook(dt,this.clock);
   {const pl=this.sim.player.position,clock=this.clock;
    for(const p of this.people){
     if(p.networkControlled)continue;
     if(p.outsideArea)continue;
     const q=p.actor.player.position,d=Math.hypot(q.x-pl.x,q.z-pl.z);
     // CPed::ProcessBuoyancy: with the water 0.6 above the ped's centre (0.9 above the feet) the ped is submerged;
     // CTaskComplexInWater then drowns a street ped (bDrownsInWater): the DROWN clip, and death when it ends.
     // bDrownsInWater, which a script can clear: a ped that does not drown stays in the water.
    if(p.health>0&&p.down===0&&!p.drowning&&!p.follow&&p.flags?.drownsInWater!==false&&p.order?.kind!=='swim'&&this.waterLevel){
      const water=this.waterLevel(q.x,-q.z,q.y+PED_ORIGIN_HEIGHT);
      // CPed::ProcessBuoyancy: the origin (a unit above the feet) 0.6 under the surface.
      if(water!==undefined&&q.y+PED_ORIGIN_HEIGHT+0.6<water){
       this.abortCPR(p);
       const duration=p.view.reactionDuration('drown')??4;
       if(p.view.hasReaction('drown'))p.view.playReaction('drown',duration);
       p.drowning={until:clock+duration};p.flee=0;p.retaliate=0;
       if(p.attract)this.leaveAttractor(p);
      }
     }
     if(p.drowning&&p.health>0&&clock>=p.drowning.until){p.drowned=true;this.damageCollider(p.collider.handle,1000,{x:0,z:1},'bullet',{weapon:WEAPON.drowning,noSource:true});}
     // CPedIntelligence::LookAtInterestingEntities: an on-screen ped that is not looking rolls one frame in a
     // hundred to look at an interesting entity within 15 units (the player, authored: the entity list is not
     // reversed) for 3 to 5 s; CTaskSimpleIKChain blends the head over 500 ms.
     if(p.health>0&&p.down===0){
      const nowMs=clock*1000;
      if(p.admiredVehicle?.vehicle.disposed&&p.look===p.admiredVehicle.look)p.look=undefined;
      if(p.look){if(!stepLookAt(p.look,nowMs,dt*1000))p.look=undefined;}
      else if(p.attract?.phase!=='idle'&&this.frameDue&&d<=LOOK_AT_RANGE&&shouldStartLookAt(!this.canSpawn(q,2),false,Math.random))p.look=startLookAt(nowMs,lookAtDurationMs(Math.random));
      const tracked=p.trackedLook,trackedPoint=tracked&&tracked.task===p.look?tracked.position():undefined;
      if(tracked){
       if(tracked.task===p.look&&!trackedPoint)p.look=undefined;
       if(tracked.task!==p.look)p.trackedLook=undefined;
      }
      if(!p.look){p.lookTarget=undefined;if(p.lookAtAttractor){p.lookAt=undefined;p.lookAtAttractor=false;}}
      let lookPoint:Vector3|undefined;
      if(p.look){
       const corpse=p.investigate&&p.lookTarget===p.investigate.body?p.lookTarget:undefined;
       const target=p.lookTarget&&(p.lookTarget.health>0||corpse)?p.lookTarget:undefined;
       const head=corpse?.view.headPosition();
       const position=target?.actor.player.position??pl,point=!target?p.lookAt:undefined;
       const admired=p.admiredVehicle,vehiclePoint=admired&&admired.look===p.look&&!admired.vehicle.disposed?admired.vehicle.car.body.translation():undefined;
       lookPoint=trackedPoint?new Vector3(trackedPoint.x,trackedPoint.y,trackedPoint.z):head??(vehiclePoint?new Vector3(vehiclePoint.x,vehiclePoint.y,vehiclePoint.z):point?new Vector3(point.x,point.y,point.z):new Vector3(position.x,position.y+.9,position.z));
      }
      p.view.setHeadLook(lookPoint,p.look?.blend??0);
     }else if(p.look){
      p.look=undefined;p.lookTarget=undefined;p.trackedLook=undefined;
      if(p.lookAtAttractor){p.lookAt=undefined;p.lookAtAttractor=false;}
      p.view.setHeadLook(undefined,0);
     }
     // CVehicle::UpdateClumpAlpha's step, which peds share: 8 a frame out, 16 a frame in, once per ProcessControl
     // frame at the PC frame limiter's 30 fps.
     const frames=dt*30,alpha=p.fadeOut?Math.max(0,p.alpha-8*frames):Math.min(255,p.alpha+16*frames);
     if(alpha!==p.alpha){p.alpha=alpha;p.view.setAlpha(alpha/255);}}}
   this.frame++;this.elapsed+=dt;this.cooldown=Math.max(0,this.cooldown-dt);
   // CPlayerPed::ProcessGroupBehaviour's gang pass (iOS 0x10036193c), every 32nd frame (m_FrameCounter & 31 == 6):
   // every GANG2 ped hates cops while the player is wanted (CAcquaintance::SetAsAcquaintance(HATE, PED_TYPE_COP)) and
   // stops once he is not (ClearAsAcquaintance), which the decision makers read for a cop as an event's source.
   if((this.frame&31)===6&&this.sim.player.health>0){
    const wanted=(this.law?.level??0)>=1;
    for(const p of this.people)if(nativePedType(p.pedType)===PED_TYPE_GANG2){if(wanted)this.setRelationship(p,ACQUAINTANCE_HATE,PED_TYPE_COP);else this.clearRelationship(p,ACQUAINTANCE_HATE,PED_TYPE_COP);}
   }
   // Positions stay fixed during this pass. Sample each active body once
   // for proximity, but keep velocities live for successive actual hits.
   this.runOverVehicles.length=0;
   const bikes=[...(this.bikes?.()??[])];
   const strikers:{vehicle:PedStriker;position:RAPIER.Vector;reachSquared:number}[]=[];
   const sample=(vehicle:PedStriker,driver?:WorldCar|PedBike)=>{
    if(!vehicle.body.isEnabled())return;
    const position=vehicle.body.translation();
    strikers.push({vehicle,position,reachSquared:((vehicle.boundRadius??Infinity)+1.2)**2});
    if(this.frameDue&&driver){
     const warning=this.runOverVehicle(driver,vehicle.body,position);
     if(warning)this.runOverVehicles.push(warning);
    }
   };
   for(const car of cars)sample({body:car.car.body,nativeBody:car.nativeBody,occupied:car.occupied,boundRadius:car.boundRadius,car},car);
   for(const bike of bikes)sample({body:bike.body,nativeBody:bike.nativeBody,occupied:bike.occupied,boundRadius:bike.boundRadius},bike);
   for(const train of this.trains?.()??[])sample(train);
   for(let i=this.pendingStrikes.length-1;i>=0;i--){const s=this.pendingStrikes[i];s.delay-=dt;if(s.delay<=0){this.pendingStrikes.splice(i,1);this.resolveStrike(s);}}
   this.installPlayerReactions();
   const bodies=this.people.filter(p=>!p.outsideArea&&p.health>0&&p.down===0).map(p=>p.actor.player.position);
   this.stepSwatRopes(dt);
   const attractorClockMs=Math.round(this.clock*1000);
   for(let index=0;index<this.people.length;index++){
    const p=this.people[index];
    // The controller integrates gravity and landing damage itself, even on a disabled
    // Rapier body. Preserve its pose and tasks while the supporting area is unloaded.
    if(p.outsideArea)continue;
    if(p.networkControlled){
     const state=p.actor.player;state.previous={...state.position};
     const center=p.down>0?.3:.9,q=state.position;
     p.body.setNextKinematicTranslation({x:q.x,y:q.y+center,z:q.z});
     p.view.step(dt,{x:0,y:state.speed>.1?1:0,cameraYaw:state.heading,walk:state.speed<=p.walkSpeed,sprint:state.speed>=(p.runSpeed+p.sprintSpeed)/2,jump:false},p.actor);
     continue;
    }
    if(p.escapeBoarding&&(!(p.fleePlayer?.shooting?.entry===p.escapeBoarding.entry&&p.flee>0||
     p.stealBack?.entry===p.escapeBoarding.entry&&p.flee<=0)||p.retaliate>0||
     p.health<=0||p.collisionWait||!this.canApproachFleeVehicle(p)))this.cancelEscapeBoarding(p);
    p.groundContactDue=false;p.scriptVelocity=undefined;
    const state=p.actor.player,previousPosition=state.previous,previousHeading=state.heading;
    if(p.health<=0)p.deadTime+=dt;else p.corpseHitReady=false;state.previous={...state.position};
    if(p.gangLean&&(p.health<=0||p.down>0||p.collisionWait||p.frozen||p.drowning||p.air||p.climb||p.flee>0||
     p.retaliate>0||p.fight||p.gunReact||p.evade||p.carReact||p.attackWave||this.hasScriptTask(p)))this.stopGangLean(p);
    if(p.collisionWait&&(!p.frozen||!p.collisionWait.groundPending)){
     if(this.collisionArrived(p,dt))p.collisionWait=undefined;else{this.waitForEntryGround(p,dt);continue;}
    }
    // A mission actor must not fall through an unloaded road, even when the script opted out of streaming.
    // Only a new placement needs remote terrain. A settled actor left behind can wait for the player to return.
    else if(p.mission&&!p.frozen&&!(this.sim.collisionLoaded?.(state.position.x,state.position.z)??true)){
     p.collisionWait={seconds:.5,reground:false,outsideScene:!p.pendingPedPlacement};
     this.waitForEntryGround(p,dt);continue;
    }
    // CTaskComplexUseSwatRope: on the rope the ped is out of the physics, put where the rope has it.
    if(p.order?.kind==='abseil'&&p.health>0&&this.stepAbseil(p,dt))continue;
    if(p.pendingPedPlacement&&!p.frozen){
     const origin=p.pendingPedPlacement==='origin';
     p.pendingPedPlacement=undefined;
     if(p.collider.isEnabled()){
      const center=p.body.translation();
      const shift=shiftedCharacterCenter(this.sim.world,p.collider,center,p.ignoredColliders);
      const y=!shift&&origin?liftedCharacterCenter(this.sim.world,p.collider,center,p.ignoredColliders):undefined;
      if(shift||y!==undefined){
       const pose=shift??{x:center.x,y:y!,z:center.z};
       p.body.setTranslation(pose,true);p.body.setNextKinematicTranslation(pose);p.collider.setTranslation(pose);
       state.position={x:pose.x,y:pose.y-(p.down>0?.3:.9),z:pose.z};state.previous={...state.position};
      }
     }
    }
    if(p.health>0&&this.onScriptAttractorScan){
     const usingEffect=!!p.attract||this.hasScriptTask(p)&&this.usingScriptAttractor?.(p)===true;
     if((p.scriptedAttractorTimer??=new NativeAttractorScanTimer()).due(attractorClockMs,usingEffect))this.onScriptAttractorScan(p);
    }
   // Crowd separation: standing bodies push apart before anything steers.
   // Scaled by the impulse decay so overlapping peds part at ~push speed.
   if(p.health>0&&p.down===0){
    const push=separationPush(state.position,bodies);
    p.impulse.x+=push.x*dt*5;p.impulse.z+=push.z*dt*5;
   }
    // bDoesntDropWeaponsWhenDead: the body keeps what it was carrying.
    if(p.health<=0&&!p.dropped){p.dropped=true;if(!p.flags?.doesntDropWeaponsWhenDead)for(const d of deadPedWeaponDrops(this.carriedWeapons(p)))this.onDropWeapon?.({...state.position},d.weapon,d.ammo,!!p.flags?.deathPickupsPersist);
     const cash=deadPedMoney({money:p.money,...pedTypeInfo(p),mission:p.mission,moneyByScript:p.moneyByScript});if(cash){p.money=0;this.onDropMoney?.({...state.position},cash);}}
    if(p.health<=0)this.deadPedMakesTyresBloody(state.position,cars);
   if(this.stepStealthVictim(p,dt))continue;
   // A ped on a jump task's climb is moved by CTaskSimpleClimb alone.
   // Killed on the wall, CTaskComplexJump's MakeAbortable lets the climb go with the death.
   if(p.climb){if(p.health>0){this.stepPedClimb(p,dt);continue;}p.climb=undefined;if(p.view.reactionName?.startsWith('climb:'))p.view.clearReaction();}
   const at=p.body.translation();
   // CPhysical clears the bike ignored by CEventKnockOffBike once their bounds separate.
   // The rider may stand up inside those bounds and still needs room to take the first step.
   if(p.knockedFromBike){
    const {body,reachSquared}=p.knockedFromBike,from=body.isValid()&&body.isEnabled()?body.translation():undefined;
    if(!from||(at.x-from.x)**2+(at.y-from.y)**2+(at.z-from.z)**2>reachSquared)p.knockedFromBike=undefined;
   }
   const crashBike=p.knockedFromBike;
   if(p.down<=0&&p.health>0)for(const {vehicle,position,reachSquared} of strikers){
    if(vehicle.body===crashBike?.body||(position.x-at.x)**2+(position.z-at.z)**2>reachSquared)continue;
    this.carStrikesPed(vehicle,p);
    if(p.down>0||p.health<=0)break;
   }
   let fleeExpired=false;
   if(p.down>0){
    // CTaskSimpleGetUp: GETUP_FRONT after a front fall, GETUP otherwise, at the clip's own pace; StartAnim first tests
    // the origin sphere against the cars and a car over the ped holds it down (bStuckUnderCar) until the car moves.
    const clip=getUpClip(p.fallClip),getUp=p.view.reactionDuration(clip)??1.37;
    p.down=Math.max(p.air?getUp+dt:0,p.down-dt);
    if(p.down<=getUp&&p.view.reactionName!==clip){
     if(getUpBlockedBy(this.carOver(p,cars)?{bike:false,standingOn:false,attached:false}:undefined)){p.stuckUnderCar=true;p.down=getUp;p.view.holdReaction();}
     else{p.stuckUnderCar=false;p.view.playReaction(clip);}
    }
    if(p.down===0){
      const position=p.body.translation(),standing={...position,y:position.y+.6},ignored=p.ignoredColliders;
      const blocksStanding=(collider:RAPIER.Collider)=>{
       if(collider.solverGroups()===PED_SOLVER_GROUPS||ignored?.has(collider.handle)||crashBike?.colliders.has(collider.handle))return false;
       // CTaskSimpleGetUp can finish underneath a two-wheeler, even after the crash collision ignore has expired.
       const body=collider.parent();
       return !body||!bikes.some(bike=>!bike.quad&&bike.body.handle===body.handle);
      };
      const clearance={...standing,y:standing.y+PED_GET_UP_FOOT_CLEARANCE/2};
      if(this.sim.world.intersectionWithShape(clearance,p.body.rotation(),PED_GET_UP_STAND_PROBE,undefined,undefined,p.collider,p.body,blocksStanding)){p.down=.8;p.view.playReaction('ko_skid_front',.8);}
     else {p.collider.setShape(PED_STAND_PROBE);p.body.setTranslation(standing,true);p.collider.setTranslation(standing);const stood=p.onStood;p.onStood=undefined;stood?.();}
    }
   }else{
    fleeExpired=p.flee>0&&p.flee<=dt;
    p.flee=Math.max(0,p.flee-dt);
   }
   // CTaskComplexSmartFleeEntity::ControlSubTask: a ped fled from is followed, dead or alive, while it exists; once it
   // is removed the flee is abandoned.
   if(p.fleePlayer?.from&&!this.people.includes(p.fleePlayer.from)){p.flee=0;p.fleePlayer=undefined;}
   // CTaskComplexKillPedOnFoot keeps the target it was built with, and CTaskComplexKillPedOnFootMelee ends once that
   // target is dead or gone (!m_target || m_fHealth <= 0): the fight is over, it never turns on the player instead.
   // A group member's kill task ends the same way, and he goes back to following.
   if(p.foe&&(p.foe.health<=0||!this.people.includes(p.foe))){p.foe=undefined;p.retaliate=0;p.fight=undefined;}
   if(p.fleePlayer?.direct&&(p.flee>0||fleeExpired)&&p.down===0)this.stepDirectFlee(p,p.fleePlayer,p.fleePlayer.direct,dt,fleeExpired);
   else if(p.fleePlayer?.tracked){
    const {tracked,shooting}=p.fleePlayer;
    if(!shooting?.approach&&!shooting?.entry&&(p.flee>0||fleeExpired))this.stepTrackedFlee(p,p.fleePlayer,tracked,dt,fleeExpired);
   }
   else this.stepPlanarFlee(p,dt);
   if(p.flee<=0)p.fleePlayer=undefined;
   if(p.event&&!this.answering(p))p.event=undefined;
   // CTaskComplexOnFire's CTaskComplexSmartFleeEntity: sprint away from the player while the fire lasts,
   // with CTX_GLOBAL_PAIN_ON_FIRE said at a tenth probability (one line at a time).
   // CTaskComplexOnFire: a ped under water has his fire put out (Extinguish) and burns no more.
   if(p.onFire>0&&this.submerged(p))p.onFire=0;
   if(p.onFire>0&&p.health>0&&p.down===0){
    p.onFire=Math.max(0,p.onFire-dt);p.flee=Math.max(p.flee,.5);p.fleeFrom={x:this.sim.player.position.x,z:this.sim.player.position.z};p.retaliate=0;p.gunReact=undefined;
    p.onFireSpeech=Math.max(0,p.onFireSpeech-dt);if(this.frameDue&&p.onFireSpeech===0&&Math.random()<.1){p.onFireSpeech=2;this.onPain?.(p,{...state.position},true);}
   }
   p.scratch=Math.max(0,p.scratch-dt);p.retaliate=Math.max(0,p.retaliate-dt);if(p.retaliate<=0||!this.sim.player.swimming)p.taunt=undefined;p.retaliateCooldown=Math.max(0,p.retaliateCooldown-dt);p.meleeCooldown=Math.max(0,p.meleeCooldown-dt);p.stagger=Math.max(0,p.stagger-dt);p.bumpCooldown=Math.max(0,p.bumpCooldown-dt);
   // The kill task that named the foe is over once its window runs out: a later fight (turf, a bump) is with the player,
   // not the ped the last one was with. A script's kill order keeps its own target.
   if(p.retaliate<=0&&p.foe&&!p.order)p.foe=undefined;
   // The fight move belongs to CTaskSimpleFight inside the kill task: a knockdown, death, flee or fire that ends the
   // kill task ends the move with it, so none is resumed (or lands) later.
   if(p.fight&&(p.down>0||p.health<=0||p.retaliate<=0&&!p.officer&&!(p.order?.kind==='destroyCar'&&p.order.melee)))p.fight=undefined;
   // CTaskComplexWander::ComputeTargetPos: each ped walks to its own point beside the node.
   const holdingEventPose=p.duckTimer!==undefined||!!p.gunAimPose||!!p.turnToFace;
   if(!p.target&&!p.order&&!p.interiorWander&&!(p.loiter&&p.areaCode)&&p.health>0&&this.catalog?.areas.size)p.target=this.nearestNode(state.position);
   const interiorWalking=p.interiorWander&&!holdingEventPose&&!p.order&&!p.attract&&!p.frozen&&!p.air&&p.health>0&&p.down===0&&p.flee<=0&&p.retaliate<=0
    &&(!p.officer||!p.goTo&&!p.chase&&!p.criminalTarget&&!p.cullZoneGuard&&!p.pursuitCarSeek&&!this.activePursuitArrest(p));
   if(p.interiorWander&&!interiorWalking&&!holdingEventPose)p.interiorWander.goal=undefined;
   const interiorGoal=interiorWalking?this.interiorWanderGoal(p):undefined;
   let to=interiorGoal??this.wanderPoint(p),dx=to.x-state.position.x,dz=to.z-state.position.z;
   // CTaskComplexRoadRage out of the car: CTaskComplexTurnToFaceEntity at the player, CTaskSimpleShakeFist (FUCKU),
   // then CTaskComplexSeekEntity and CTaskComplexKillPedOnFoot for 20 s.
   if(p.rage&&p.health>0&&p.down===0){
    const pp=this.sim.player.position;let delta=Math.atan2(pp.x-state.position.x,pp.z-state.position.z)-state.heading;delta=Math.atan2(Math.sin(delta),Math.cos(delta));
    const turn=p.headingChange*Math.PI/180*50*dt;state.heading+=Math.max(-turn,Math.min(turn,delta));dx=0;dz=0;
    if(p.rage.phase==='face'){if(Math.abs(delta)<=.2){const shake=p.view.hasReaction('fucku')?p.view.reactionDuration('fucku')??1.3:1.3;if(p.view.hasReaction('fucku'))p.view.playReaction('fucku');p.rage={phase:'shake',time:shake};}}
    else{p.rage.time-=dt;if(p.rage.time<=0){p.rage=undefined;p.loiter=false;this.killPedOnFoot(p);p.retaliate=Math.max(p.retaliate,ROAD_RAGE_SEEK_SECONDS);}}
   }
   // The answer to the player's Y or N: face him, say the line (and give him the finger for an N), then walk on.
   if(p.chat&&(p.health<=0||p.down>0||p.flee>0||p.retaliate>0||p.rage))p.chat=undefined;
   if(p.chat){
    const pp=this.sim.player.position;let delta=Math.atan2(pp.x-state.position.x,pp.z-state.position.z)-state.heading;delta=Math.atan2(Math.sin(delta),Math.cos(delta));
    const turn=p.headingChange*Math.PI/180*50*dt;state.heading+=Math.max(-turn,Math.min(turn,delta));dx=0;dz=0;
    const before=p.chat.delay;p.chat.delay-=dt;p.chat.time-=dt;
    if(before>0&&p.chat.delay<=0){
     const at={...state.position};if(p.chat.reply==='greet')this.onGreet?.(p,at);else this.onThreat?.(p,at);
     if(p.chat.fist&&p.view.hasReaction('fucku'))p.view.playReaction('fucku');
    }
    if(p.chat.time<=0)p.chat=undefined;
   }
   // A script's task outranks the wander it replaced, and lasts until its own time or tolerance says it is
   // done. The wander's own arrival and crossing are held off while it does, because the ped is not wandering.
   if(p.order?.kind==='chat'&&p.order.ambient&&!this.calmWanderer(p)){
    if(p.view.reactionName===CHAT_CLIP)p.view.clearReaction();
    p.order=undefined;
   }
   let orderSpeed:number|undefined,walkingStraightToDoor=false,busStanding=false,attractorSlide:{x:number;z:number}|undefined;
   let attractorCollisionGoal:{x:number;z:number}|undefined;
   const objectSteer=p.walkRoundObject&&this.stepWalkRoundObject(p,dt);
   if(objectSteer){dx=objectSteer.dx;dz=objectSteer.dz;orderSpeed=objectSteer.speed;}
   else if(p.order&&p.health>0&&p.down===0){
    if(p.order.kind==='dive'){dx=0;dz=0;if(!p.evade)this.startNextOrder(p);}
    else if(p.order.kind==='smartFlee'){
     dx=0;dz=0;if(p.flee<=0)this.startNextOrder(p);
    }else if(p.order.kind==='standStill'){
     dx=0;dz=0;p.order.remaining-=dt;if(p.order.remaining<=0)this.startNextOrder(p);
    }else if(p.order.kind==='killPed'){
     // Over once the target is dead or gone (or the player dead), or when the task's own time runs out; the
     // retaliation it holds up ends with it. Until then the combat below moves and fights.
     const o=p.order;dx=0;dz=0;o.remaining-=dt;
     const over=o.foe?o.foe.health<=0||!this.people.includes(o.foe):this.sim.player.health<=0||o.exitAmbush&&(!this.law?.level||this.law.arrested);
     const everybodyBackOff=this.law?.native.everybodyBackOff;
     // Roadblock guards lack waitForPlayerToBeSafe: their two-second pause ends the scripted attack.
     if((o.exitAmbush||o.roadblockGuard)&&everybodyBackOff)o.safePauseUntil??=this.clock+(o.exitAmbush?10:2);
     else if(o.exitAmbush)o.safePauseUntil=undefined;
     if(o.safePauseUntil!==undefined){
      orderSpeed=0;p.retaliate=0;p.foe=undefined;p.fight=undefined;p.pistolWhip=undefined;
      if(p.gunFight)p.gunFight.shooting=false;
     }
     if(over||o.remaining<=0||o.safePauseUntil!==undefined&&this.clock>=o.safePauseUntil){p.retaliate=0;p.foe=undefined;p.fight=undefined;this.startNextOrder(p);}
     else if(o.safePauseUntil===undefined){p.foe=o.foe;p.retaliate=Math.max(p.retaliate,1);}
    }else if(p.order.kind==='arrestPed'){
     ({dx,dz,speed:orderSpeed}=this.stepScriptArrest(p,p.order,dt,cars));
    }else if(p.order.kind==='playAnim'){
     const o=p.order;dx=0;dz=0;
     // elapsed -1 marks a clip still being read.
     if(!o.started){p.view.playReaction(o.clip,o.loop||o.hold||o.finishFade?Number.POSITIVE_INFINITY:undefined,false,0,o.loop);o.started=true;o.elapsed=0;}
     else if(o.elapsed>=0){
      o.elapsed+=dt;o.remaining-=dt;
      // The script's time ends the task, a looped clip included; otherwise it ends as the clip does, or when something
      // else (a fall, a hit) has taken the ped's pose.
      // A held clip the task lets go (hands up) lasts the task's time rather than the clip's.
      // The clip ends when its own time does (SET_CHAR_ANIM_SPEED can stop it, SET_CHAR_ANIM_CURRENT_TIME move it).
      const replaced=p.view.reactionName!==o.clip,ended=!o.loop&&!(o.hold&&o.release)&&(p.view.reactionProgress??1)>=1;
      if(o.remaining<=0||replaced||ended){
       if(!replaced){
        if(o.hold&&!o.release)p.heldScriptClip=o.clip;
        else if(ended&&o.finishFade)p.view.fadeFinishedReaction();
        else p.view.clearReaction();
       }
       this.startNextOrder(p);
       if(!replaced&&ended)o.onClipFinished?.();
      }
     }
    }else if(p.order.kind==='goToPointShooting'&&p.order.aimBranch==='gunControl'){
     // CTaskSimpleGunControl: aim-walks toward the point (local x and y beyond the radius, strictly) and stands aiming
     // inside it; over when its 600 s run out, or when the aim ped is beyond the weapon's range.
     const o=p.order,q=p.actor.player.position,gx=o.x-q.x,gz=o.z-q.z,distance=Math.hypot(gx,gz);dx=0;dz=0;
     o.remaining=(o.remaining??GUN_CONTROL_AIM_SECONDS)-dt;
     const aimAt=o.target?o.target.actor.player.position:o.player?this.sim.player.position:undefined;
     // bIgnoreWeaponRange (TASK_SET_IGNORE_WEAPON_RANGE_FLAG) keeps it aiming past the range.
     const range=p.weapon?.info.weaponRange??0,outOfRange=!p.flags?.ignoreWeaponRange&&!!aimAt&&Math.hypot(aimAt.x-q.x,aimAt.y-q.y,aimAt.z-q.z)>range;
     if(o.remaining<=0||outOfRange)this.startNextOrder(p);
     else if(distance>o.radius){({x:dx,z:dz}=this.roundCars(p,o,cars));orderSpeed=p.walkSpeed;}
    }else if(p.order.kind==='goToPointShooting'){
     const o=p.order,q=p.actor.player.position,gx=o.x-q.x,gz=o.z-q.z,distance=Math.hypot(gx,gz);dx=0;dz=0;
     // ControlSubTask asks for an arm-aimed weapon every frame of the walk: one taken up on the way starts the aim.
     if(o.aimBranch==='walk'&&p.weapon&&hasWeaponFlag(p.weapon.info,WEAPON_FLAG.aimWithArm))o.aimBranch='arm';
     if(goToPointArrived(distance,o.y===undefined?undefined:q.y+PED_ORIGIN_HEIGHT-o.y,o.radius,state.speed*dt))this.startNextOrder(p);
     else{({x:dx,z:dz}=this.roundCars(p,o,cars));const moveState=goToPointMoveState(o.moveState,distance,GO_STRAIGHT_MOVE_STATE_RADIUS);orderSpeed=moveState>=7?p.sprintSpeed:moveState>=5?p.runSpeed:p.walkSpeed;}
    }else if(p.order.kind==='destroyCar'){
     const o=p.order,car=this.resolveScriptVehicle?.(o.vehicle)?.entity();dx=0;dz=0;
     // ControlSubTask: the task is over once the car's health is gone (or the car is).
     if(!destroyCarTargetActive(car)){if(o.melee)p.fight=undefined;this.startNextOrder(p);}
     else{
      const q=p.actor.player.position,c=car.car.body.translation(),distance=Math.hypot(c.x-q.x,c.y-(q.y+PED_ORIGIN_HEIGHT),c.z-q.z);
      const reach=car.boundRadius+DESTROY_CAR_MELEE_REACH;
      if(o.melee){
       if(o.phase==='first')o.phase=distance<=reach?'attack':'seek';
       if(o.phase==='seek'){
        if(distance<=reach)o.phase='attack';
        else{({x:dx,z:dz}=this.roundCars(p,c,[...cars].filter(other=>other!==car)));orderSpeed=p.runSpeed;}
       }else if(distance>reach+DESTROY_CAR_MELEE_SLACK){o.phase='seek';o.face=undefined;p.fight=undefined;}
       else{
        // A strike has to reach the body, so the fight closes on the car's collision where it is nearest.
        const body=car.car.body.handle,near=this.sim.world.projectPoint({x:q.x,y:q.y+PED_ORIGIN_HEIGHT,z:q.z},true,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,undefined,cl=>cl.parent()?.handle===body);
        o.face=near?{x:near.point.x,z:near.point.z}:{x:c.x,z:c.z};
        if(!p.fight&&Math.hypot(o.face.x-q.x,o.face.z-q.z)>NATIVE_MELEE_COMBOS.UNARMED.range*.8){dx=o.face.x-q.x;dz=o.face.z-q.z;orderSpeed=p.walkSpeed;}
       }
      }else{
       // CTaskComplexDestroyCarArmed: a stationary ped pauses instead of seeking. Only the pause uses target range;
       // the initial and seeking subtasks use the narrower half-weapon-range thresholds.
       const stay=!!p.flags?.stayInSamePlace,weapon=p.weapon?.info,range=weapon?.weaponRange??0;
       if(o.phase==='first'){
        o.phase=distance<=Math.max(.8,range*.5*.9)?'attack':stay?'pause':'seek';
        o.remaining=o.phase==='attack'?DESTROY_CAR_GUN_SECONDS:DESTROY_CAR_PAUSE_SECONDS;
       }else if(o.phase==='pause'){
        if((o.remaining-=dt)<=0){
         o.phase=!stay?'seek':distance<(weapon?.targetRange??0)?'attack':'pause';
         o.remaining=o.phase==='attack'?DESTROY_CAR_GUN_SECONDS:DESTROY_CAR_PAUSE_SECONDS;
        }
       }else if(o.phase==='attack'&&((o.remaining-=dt)<=0||!!weapon&&!p.flags?.ignoreWeaponRange&&distance>range)){
        o.phase=stay?'pause':'seek';o.remaining=DESTROY_CAR_PAUSE_SECONDS;
       }
       if(o.phase==='seek'){
        if(distance<range*.5*1.1||stay){o.phase='attack';o.remaining=DESTROY_CAR_GUN_SECONDS;}
        else{({x:dx,z:dz}=this.roundCars(p,c,[...cars].filter(other=>other!==car)));orderSpeed=p.runSpeed;}
       }
      }
     }
    }else if(p.order.kind==='gunAt'){
     // Standing to aim; the gun block below points and fires. The task ends with its time or its target.
     const o=p.order;dx=0;dz=0;o.remaining-=dt;
     const gone=o.target!==undefined&&(o.target.health<=0||!this.people.includes(o.target))||o.player&&this.sim.player.health<=0;
     if(o.remaining<=0||gone)this.startNextOrder(p);
    }else if(p.order.kind==='rolling'){
     // CTaskSimpleRunAnim: the clip's root movement carries the ped (sideways for a roll), through the character
     // controller so a wall still stops it; over when the clip has played.
     const o=p.order;dx=0;dz=0;
     if(o.ready){
      const duration=p.view.reactionDuration(o.clip)??0,to=Math.min(duration,o.elapsed+dt),m=p.view.reactionClipMotion(o.clip,o.elapsed,to),h=p.actor.player.heading;
      p.animShift={x:-Math.cos(h)*m.x+Math.sin(h)*m.y,z:Math.sin(h)*m.x+Math.cos(h)*m.y};o.elapsed=to;
      if(to>=duration){if(p.view.reactionName===o.clip)p.view.clearReaction();this.startNextOrder(p);}
     }
    }else if(p.order.kind==='sitting'){
     // CTaskComplexSitDownThenIdleThenStandUp: CTaskSimpleStandStill(100), CTaskSimpleSitDown's SEAT_down,
     // CTaskSimpleSitIdle's SEAT_idle (at a random 0.9 to 1.5 speed) for its time, CTaskSimpleStandUp's SEAT_up.
     const o=p.order;dx=0;dz=0;o.time+=dt;
     if(o.time>=o.until){
      o.time=0;
      if(o.phase==='pre'){o.phase='down';o.until=p.view.reactionDuration('seat_down')??1;if(p.view.hasReaction('seat_down'))p.view.playReaction('seat_down');}
      else if(o.phase==='down'){o.phase='idle';o.until=o.idleMs/1000;if(p.view.hasReaction('seat_idle'))p.view.playReaction('seat_idle',o.until+.5,false,0,false,.9+Math.random()*.6);}
      else if(o.phase==='idle'){o.phase='up';o.until=p.view.reactionDuration('seat_up')??1;if(p.view.hasReaction('seat_up'))p.view.playReaction('seat_up');}
      else{if(p.view.reactionName==='seat_up')p.view.clearReaction();this.startNextOrder(p);}
     }
    }else if(p.order.kind==='fallingDown'){
     // CTaskComplexFallAndGetUp: over once CTaskSimpleGetUp has stood the ped up.
     dx=0;dz=0;if(p.down===0)this.startNextOrder(p);
    }else if(p.order.kind==='jumping'){
     // CTaskComplexJump: over once the ped has climbed, or landed and stood (CTaskComplexInAirAndLand).
     dx=0;dz=0;if(!p.climb&&!p.air&&p.landing===undefined)this.startNextOrder(p);
    }else if(p.order.kind==='duckFor'){
     dx=0;dz=0;p.order.remaining-=dt;
     if(p.order.remaining<=0){p.actor.player.crouched=false;this.startNextOrder(p);}
    }else if(p.order.kind==='followRoute'){
     // CTaskSimpleGoToPoint to each point at a 0.5 radius (no stand at the last: standStillAfterMove is false).
     const o=p.order,q=p.actor.player.position,point=o.points[o.at];dx=0;dz=0;
     const gx=point.x-q.x,gz=point.z-q.z,distance=Math.hypot(gx,gz);
     if(goToPointArrived(distance,point.y>MAP_Z_LOW_LIMIT?q.y+PED_ORIGIN_HEIGHT-point.y:undefined,GO_TO_POINT_RADIUS,state.speed*dt)){
      // CTaskComplexFollowPatrolRoute::CreateNextSubTask (iOS 0x10040cca4): a point with a clip plays it (a
      // CTaskSimpleRunNamedAnim to its end) before the route goes on.
      const anim=o.anims?.[o.at];
      if(anim){this.applyOrder(p,{kind:'playAnim',file:anim.file,name:anim.name,loop:false,keepLastFrame:false,seconds:Number.POSITIVE_INFINITY});const now=p.order as Pedestrian['order'];if(now?.kind==='playAnim')now.resume=o;else if(!nextRoutePoint(o))this.startNextOrder(p);}
      else if(!nextRoutePoint(o))this.startNextOrder(p);
     }
     else{({x:dx,z:dz}=this.roundCars(p,point,cars));orderSpeed=o.moveState>=7?p.sprintSpeed:o.moveState>=5?p.runSpeed:p.walkSpeed;}
    }else if(p.order.kind==='chat'){
     const o=p.order,q=state.position;dx=0;dz=0;
     const alive=o.partner?this.people.includes(o.partner)&&o.partner.health>0:this.sim.player.health>0;
     const partner=alive?(o.partner?.actor.player.position??this.sim.player.position):undefined;
     const other=o.partner?(o.partner.order?.kind==='chat'&&o.partner.order.partner===p?o.partner.order.task:undefined):this.playerChat?.(p);
     const control=stepPartnerChat(o.task,other,{x:q.x,y:-q.z,z:q.y+PED_ORIGIN_HEIGHT},partner&&{x:partner.x,y:-partner.z,z:partner.y+PED_ORIGIN_HEIGHT},state.heading,state.speed,dt);
     if(control.kind==='chat'){
      if(p.view.hasReaction(CHAT_CLIP)&&p.view.reactionName!==CHAT_CLIP)p.view.playReaction(CHAT_CLIP,Infinity,false,0,true);
     }else if(p.view.reactionName===CHAT_CLIP)p.view.clearReaction();
     if(control.kind==='done'){
      if(o.ambient)p.order=undefined;else this.startNextOrder(p);
     }
     else if(control.point){
      const target={x:control.point.x,z:-control.point.y};
      if(control.kind==='move'){({x:dx,z:dz}=this.roundCars(p,target,cars));orderSpeed=p.walkSpeed;}
      else{const yaw=Math.atan2(target.x-q.x,target.z-q.z);state.heading=achieveHeadingStep(state.heading,yaw,p.headingChange,dt).heading;}
     }
    }else if(p.order.kind==='swim'){
     // CTaskSimpleSwim::ProcessPed for a ped the game drives: ProcessControlAI aims it at the point and picks the
     // stroke. CPed::ProcessBuoyancy ends it with no water at all, and counts m_fSwimStopTime while the ped stands where
     // its origin is not 0.6 under; past SWIM_STOP_TIME the task is over.
     const o=p.order,q=p.actor.player.position,water=this.waterLevel?.(q.x,-q.z,q.y+PED_ORIGIN_HEIGHT);
     o.stopTime=water===undefined?SWIM_STOP_TIME+1:o.grounded&&!(q.y+PED_ORIGIN_HEIGHT+.6<water)?o.stopTime+dt*50:0;
     dx=0;dz=0;
     if(o.stopTime>SWIM_STOP_TIME)this.startNextOrder(p);
     else{
      const gx=o.target.x-q.x,gz=o.target.z-q.z,stroke=aiSwimStroke(Math.hypot(gx,gz),o.animSpeed),keep=Math.pow(.9,dt*50);
      // ProcessSwimmingResistance: the move speed takes the stroke's shift through 0.9 a step.
      o.speed=o.speed*keep+stroke.speed*(1-keep);o.state=stroke.state;
      dx=gx;dz=gz;orderSpeed=o.speed;
      const a=p.actor.player;a.swimming=true;a.swimState=stroke.state;a.swimBlend=stroke.rate;
      // ProcessPed: the swimmer is not in the air (bIsInTheAir), whatever fall brought him into the water.
      if(p.air){if(p.view.reactionName&&/^fall_/.test(p.view.reactionName))p.view.clearReaction();p.air=undefined;}
      p.landing=undefined;
     }
    }else if(p.order.kind==='followNodeRoute'){
     const o=p.order,q=p.actor.player.position;dx=0;dz=0;
     // Out of time, the stand-still sub-task teleports the ped onto the target and the task is over.
     if(o.remaining!==Number.POSITIVE_INFINITY)o.remaining-=dt;
     if(o.remaining<=0){this.placeOnGround(p,o.target.x,o.target.z,o.target.y);this.startNextOrder(p);}
     else{
      // A moving prop or a building detour can interrupt the plotted route. Recheck indoor routes while the ped is
      // blocked, including when a wall detour is keeping it moving short of its destination.
      if((p.blocked>.3||p.walkRound)&&!p.frozen&&this.clock>=(o.nextObstacleReplan??0)&&(p.areaCode??this.visibleArea?.()??0)!==0){
       o.nextObstacleReplan=this.clock+1;
       const points=this.localPedRoute(q,o.target);
       if(points){
        Object.assign(o,{points,nodes:[],at:0,lastIsTarget:true,pointRadius:INTERIOR_ROUTE_POINT_RADIUS});
        o.corner=this.routeCorner(p,o);p.blocked=0;
       }
      }
      const point=o.points[o.at],gx=point.x-q.x,gz=point.z-q.z,distance=Math.hypot(gx,gz),last=o.lastIsTarget&&o.at===o.points.length-1;
      // The legs between nodes are CTaskSimpleGoToPoint at the task's move state; the last, to the target, is
      // CTaskComplexGoToPointAndStandStill with the task's tolerance and slow-down distance.
      const reached=goToPointArrived(distance,q.y+PED_ORIGIN_HEIGHT-point.y,last?o.tolerance:o.pointRadius,state.speed*dt);
      if(reached){
       if(last){
        // CTaskSimpleStandStill starts an idle blend at 8/s. The outgoing locomotion still carries the ped forward.
        const x=(q.x-previousPosition.x)/dt,z=(q.z-previousPosition.z)/dt;
        if(x||z)p.routeStop={x,z,remaining:1/NODE_ROUTE_STOP_BLEND};
        this.startNextOrder(p);
       }else{
        if(++o.at>=o.points.length){const plan=this.planNodeRoute(p,o.target,{keepNodesHeadingAway:o.keepNodesHeadingAway,currentNode:o.nodes[o.points.length-1]});Object.assign(o,{points:plan.points,nodes:plan.nodes,lastIsTarget:plan.lastIsTarget,at:plan.resumeAt,pointRadius:plan.pointRadius});}
        o.corner=this.routeCorner(p,o);
       }
      }else{
       ({x:dx,z:dz}=this.roundCars(p,point,cars));
       const moveState=last?goToPointMoveState(o.moveState,distance,FOLLOW_NODE_SLOW_DOWN_DISTANCE):o.moveState;
       orderSpeed=moveState>=7?p.sprintSpeed:moveState>=5?p.runSpeed:p.walkSpeed;
       // CTaskSimpleGoToPointFine round a sharp corner (blending on): the move ratio eases down near the point.
       const ratio=!last&&o.corner?cornerMoveRatio(o.corner,gx*gx+gz*gz+(q.y+PED_ORIGIN_HEIGHT-point.y)**2,o.moveState):undefined;
       if(ratio!==undefined)orderSpeed=ratio<=2?p.walkSpeed+(p.runSpeed-p.walkSpeed)*(ratio-1):p.runSpeed+(p.sprintSpeed-p.runSpeed)*(ratio-2);
      }
     }
    }else if(p.order.kind==='seekAiming'){
     const o=p.order,q=p.actor.player.position;dx=0;dz=0;
     const holder=o.target?(o.target.health>0&&this.people.includes(o.target)?o.target.actor.player:undefined):this.sim.player;
     // The sought ped gone, the task has nothing to seek (CreateNextSubTask answers nothing).
     if(!holder)this.startNextOrder(p);
     else{
      const gx=holder.position.x-q.x,gz=holder.position.z-q.z,distance=Math.hypot(gx,gz);
      o.remaining-=dt;
      if(o.phase==='stand'){
       // CTaskSimpleStandStill{2000}, cut short once the ped is seekRadius off; then the seek again.
       if(o.remaining<=0||distance>=o.seekRadius){o.phase='seek';o.remaining=SEEK_ENTITY_MAX_SECONDS;}
      }else if(distance<=o.seekRadius||o.remaining<=0){o.phase='stand';o.remaining=SEEK_AIMING_STAND_SECONDS;}
      else{({x:dx,z:dz}=this.roundCars(p,holder.position,cars));orderSpeed=goToPointMoveState(6,distance,GO_TO_PED_WALK_DISTANCE)>=6?p.runSpeed:p.walkSpeed;}
     }
    }else if(p.order.kind==='gotoPed'){
     const o=p.order,q=p.actor.player.position;dx=0;dz=0;
     const point=o.point?.(),holder=o.point?(point&&{position:{x:point.x,y:point.z,z:-point.y},heading:0}):o.target?(o.target.health>0&&this.people.includes(o.target)?o.target.actor.player:undefined):this.sim.player;
     // The offset point: the target's native heading is its yaw less half a turn; the native offset (-sin a, cos a)
     // runs (-sin a, -cos a) here.
     const target=holder&&(o.offset?(()=>{const a=holder.heading-Math.PI+o.offset!.angle;return {x:holder.position.x-Math.sin(a)*o.offset!.radius,y:holder.position.y,z:holder.position.z-Math.cos(a)*o.offset!.radius};})():holder.position);
     if(o.remaining!==Number.POSITIVE_INFINITY)o.remaining-=dt;
     if(!target||o.remaining<=0||(o.footsteps&&!o.target&&this.sim.player.health<=0))this.startNextOrder(p);
     else if(o.footsteps){
      const next=o.footsteps.update(dt,q,target,(from,to)=>{
       const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,length=Math.hypot(dx,dy,dz);
       return length<1e-3||!this.sim.world.castRay(new RAPIER.Ray({x:from.x,y:from.y+PED_ORIGIN_HEIGHT,z:from.z},
        {x:dx/length,y:dy/length,z:dz/length}),length,true,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,undefined,undefined,this.pedRouteObstacle);
      });
      if(next?.seek){
       ({dx,dz}=this.seekStep(p,{...next.point,y:next.point.y+PED_ORIGIN_HEIGHT},dt,{keepWaypointDistance:true}));
       orderSpeed=p.runSpeed;
      }else{
       p.seekRoute=undefined;
       if(next){({x:dx,z:dz}=this.roundCars(p,next.point,cars));orderSpeed=next.run?p.runSpeed:p.walkSpeed;}
      }
     }
     else{
      const gx=target.x-q.x,gz=target.z-q.z,distance=Math.hypot(gx,gz);
      // Too far behind (CTaskComplexWalkAlongsidePed's give-up distance), the task is over.
      if(o.giveUp!==undefined&&distance>=o.giveUp)this.startNextOrder(p);
      // Following, the ped waits where it is until the target moves off again.
      else if(distance<=o.radius&&o.follow){}
      // Achieved: CTaskComplexTurnToFaceEntityOrCoord (bFaceEntityWhenDone), then the task is over.
      else if(distance<=o.radius)p.order={kind:'achieveHeading',heading:o.offset&&holder?Math.atan2(holder.position.x-q.x,holder.position.z-q.z):Math.atan2(gx,gz)};
      else{({x:dx,z:dz}=this.roundCars(p,target,cars));orderSpeed=o.sprint?p.sprintSpeed:o.follow||goToPointMoveState(6,distance,GO_TO_PED_WALK_DISTANCE)<6?p.walkSpeed:p.runSpeed;}
     }
    }else if(p.order.kind==='enterCar'){
     const approach=this.advanceVehicleEntry(p,p.order,dt,cars);
     if(approach)({dx,dz,walkingStraightToDoor,orderSpeed}=approach);
     else{dx=0;dz=0;}
    }else if(p.order.kind==='goToPoint'){
     const o=p.order;dx=0;dz=0;
     // CTaskComplexGoToPointAndStandStillTimed::ControlSubTask: out of time and not yet standing, the ped is put on
     // the point, CPedPlacement::FindZCoorForPed's ground under it.
     if(o.remaining!==Number.POSITIVE_INFINITY){o.remaining-=dt;if(o.remaining<=0){o.remaining=Number.POSITIVE_INFINITY;this.placeOnGround(p,o.x,o.z,o.y);}}
     const q=p.actor.player.position,gx=o.x-q.x,gz=o.z-q.z,distance=Math.hypot(gx,gz);
     const heightGap=o.y===undefined?undefined:q.y+PED_ORIGIN_HEIGHT-o.y;
     // The native prediction projects the ped's actual movement onto the approach to the waypoint.
     const passed=gx*(q.x-previousPosition.x)+gz*(q.z-previousPosition.z)>=gx*gx+gz*gz;
     if(goToPointCircled(o,gx,gz,heightGap)||goToPointArrived(distance,heightGap,o.radius,0)||passed)this.startNextOrder(p);
     else{
      if(o.mapAttractor&&distance<1.5)attractorCollisionGoal=o;
      ({x:dx,z:dz}=this.roundCars(p,o,cars));
      const moveState=goToPointMoveState(o.moveState,distance,o.moveStateRadius);
      orderSpeed=moveState>=7?p.sprintSpeed:moveState>=5?p.runSpeed:p.walkSpeed;
     }
    }else if(p.order.kind==='slideToCoord'){
     // CTaskSimpleSlideToCoord::ProcessPed (iOS 0x10040d958): the slide is the clip's moving shift for the frame, the
     // heading the aiming rotation the ped turns to.
     const o=p.order,step=slideToCoordStep(state.position,o,o.speed,dt);dx=0;dz=0;o.remaining-=dt;
     if(!step.reached)p.animShift=step.shift;
     const turned=achieveHeadingStep(state.heading,o.heading,p.headingChange,dt);state.heading=turned.heading;
     const off=Math.abs(Math.atan2(Math.sin(o.heading-state.heading),Math.cos(o.heading-state.heading)));
     if(o.remaining<=0||step.reached&&off<SLIDE_HEADING_TOLERANCE)this.startNextOrder(p);
    }else if(p.order.kind==='abseil'){dx=0;dz=0;
    }else{
     dx=0;dz=0;
     const turned=achieveHeadingStep(state.heading,p.order.heading,p.headingChange,dt);
     state.heading=turned.heading;
     if(turned.done)this.startNextOrder(p);
    }
    // A task that holds the ped where it is (standing, a clip, aiming, ducking, talking, turning) gives it no move state,
    // so its pace stops rather than walking on the spot; a follower's default stand moves with the group, and a kill
    // task's own combat sets the pace.
    const held=p.order;
    if(orderSpeed===undefined&&dx===0&&dz===0&&held&&held.kind!=='killPed'&&!(held.kind==='standStill'&&held.isDefault&&p.follow))orderSpeed=0;
   }
   // physicalFlags.bDontApplySpeed: a frozen ped keeps its place whatever else it was doing.
   if(p.frozen){dx=0;dz=0;}
   const fireEscape=this.fleeingVehicleFire(p);
   let fleeing=p.flee>0&&p.down===0&&p.retaliate<=0&&(!p.officer||fireEscape||!!p.fleePlayer?.tracked&&!p.goTo&&!this.activePursuitArrest(p));
   // Wanted level alone does not end CTaskComplexWanderCop; a new assignment does.
   const copAssigned=p.officer&&(this.activePursuitArrest(p)||!!p.pursuitCarSeek||!!p.cullZoneGuard||!!p.chase||!!p.criminalTarget||!!p.goTo);
   if(p.crossing&&(copAssigned||p.order))this.cancelCrossing(p);
   const wandering=!!p.target&&!p.order&&!p.loiter&&!fleeing&&!p.crossing&&!copAssigned&&!p.investigate&&!p.disturbance&&!holdingEventPose&&p.scratch<=0;
   const canScanWander=wandering&&this.activeWanderer(p)&&!/^(COP|MEDIC|CRIMINAL)$/i.test(pedTypeName(p)??'');
   if(p.admiredVehicle&&(!canScanWander||this.elapsed>=p.admiredVehicle.until)){
    if(p.look&&p.look===p.admiredVehicle.look){p.look=undefined;p.view.setHeadLook(undefined,0);}
    p.admiredVehicle=undefined;
   }
   if(canScanWander&&!p.admiredVehicle){this.scanStandardWander(p);fleeing=p.flee>0;}
   if(p.admiredVehicle||wandering&&p.order?.kind==='chat'){dx=0;dz=0;orderSpeed=0;}
   else if(wandering&&!fleeing&&!p.avoid&&p.retaliate<=0&&(p.stuck?.seconds??0)>WANDER_STUCK_SECONDS){this.scratchHead(p);to=this.wanderPoint(p);dx=to.x-state.position.x;dz=to.z-state.position.z;}
   else if(wandering&&!fleeing&&!p.avoid&&this.wanderArrived(p,to,dt)){
    if(p.allNodesBlocked)this.scratchHead(p);
    else{
     const previous=p.previousNode?.address;
     this.chooseTarget(p);
     const next=p.target?.address;
     if(previous&&next&&previous.area===next.area&&previous.node===next.node)
      p.crossing={heading:state.heading,lights:false,phase:'reversePause',time:0,standFor:.5};
     else this.startCrossing(p);
     p.blocked=0;
    }
    to=this.wanderPoint(p);dx=to.x-state.position.x;dz=to.z-state.position.z;
   }
   // ScanForBlockedNodes reroutes the go-to; CreateNextSubTask consumes a failed reroute by scratching instead.
   else if(wandering&&!fleeing&&!p.avoid&&!p.allNodesBlocked&&this.wanderNodeBlocked(p,to)){
    this.chooseTarget(p,true);p.blocked=0;to=this.wanderPoint(p);
    if(this.wanderNodeBlocked(p,to))p.allNodesBlocked=true;
    dx=to.x-state.position.x;dz=to.z-state.position.z;
   }
   if(p.loiter&&p.flee<=0&&p.down===0&&p.retaliate<=0){dx=0;dz=0;}
   if(!p.order&&!p.loiter&&!fleeing&&!p.attract&&!p.admiredVehicle&&!p.crossing&&!copAssigned&&!p.follow&&!p.party&&!p.investigate&&!p.disturbance&&!holdingEventPose&&p.health>0&&p.down===0){
    p.attractScan-=dt;if(p.attractScan<=0){p.attractScan=ATTRACTOR_SCAN_SECONDS;this.noticeAttractor(p);}
   }
   if(!p.order&&!p.loiter&&!fleeing&&!p.attract&&!p.crossing&&!p.admiredVehicle&&p.health>0&&p.down===0&&(p.avoid||dx||dz)){
    const step=this.avoidOtherPeds(p,dt,{x:dx,z:dz},to);if(step){dx=step.x;dz=step.z;}
   }else p.avoid=undefined;
   if(p.attract?.bus?.boarding&&p.order)this.leaveAttractor(p);
   if(p.attract&&!p.order){
    const calm=p.flee<=0&&p.down===0&&p.retaliate<=0&&p.stagger<=0&&!p.evade&&!p.gunReact&&!p.carReact&&!p.fight&&p.health>0;
    // CTaskComplexSitDownThenIdleThenStandUp::MakeAbortable refuses any abort below IMMEDIATE and zeroes the idle: a
    // sitter disturbed alive and on his feet stands up first (SEAT_up), then answers; only death or a knockdown cuts the pose.
    const a=p.attract,seated=(a.type===PED_ATTRACTOR.seat||a.type===PED_ATTRACTOR.step)&&(a.phase==='sit'||a.phase==='idle'||a.phase==='up');
    const standsFirst=!calm&&seated&&p.health>0&&p.down===0;
    if(a.bus?.boarding?.phase==='falling'&&p.health>0){
     this.stepBusStop(p,dt,cars);dx=0;dz=0;orderSpeed=0;
    }
    else if(!calm&&!standsFirst)this.leaveAttractor(p);
    else if(standsFirst){if(!a.leaving){a.leaving=true;if(a.phase!=='up')a.until=Math.min(a.until,a.time);}dx=0;dz=0;state.heading=a.heading;this.stepAttractor(p,dt);}
    else if(p.attract.phase==='go'&&p.attract.goal){
     // GoToAttractor first goes within half a unit, then slides into position while turning to face the slot.
     a.time+=dt;
     const goal=p.attract.goal,gx=goal.x-state.position.x,gz=goal.z-state.position.z,distance=Math.hypot(gx,gz);
     if(a.time<a.startAt){dx=0;dz=0;}
     else if(a.slideTime!==undefined||distance<.5){
      dx=0;dz=0;orderSpeed=0;
      a.slideTime=(a.slideTime??0)+dt;
      state.heading=turnToward(state.heading,a.heading,dt,p.headingChange);
      const delta=state.heading-a.heading;
      if(a.slideTime>2||distance<.05&&Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<.1)this.arriveAttractor(p);
      else if(distance>=.05){
       const shift=1-Math.pow(.5,dt*50);
       attractorSlide={x:gx*shift,z:gz*shift};
      }
     }else{
      dx=gx;dz=gz;orderSpeed=a.type===PED_ATTRACTOR.shelter&&distance>=2?p.runSpeed:p.walkSpeed;
      if(distance<1.5)attractorCollisionGoal=goal;
     }
    }
    else{
     const busStep=a.phase==='stand'&&a.type===PED_ATTRACTOR.stop?this.stepBusStop(p,dt,cars):undefined;
     if(busStep){dx=busStep.x;dz=busStep.z;busStanding=!dx&&!dz;orderSpeed=busStanding?0:p.runSpeed;}
     else{dx=0;dz=0;state.heading=a.heading;if(a.phase!=='wait')this.stepAttractor(p,dt);}
    }
   }
   // CTaskComplexInvestigateDeadPed: TASK_SIMPLE_STAND_STILL 1000 ms, CTaskComplexGoToPointAndStandStill at a run to
   // 2 units from the body (target radius 0.5), CTaskSimpleAchieveHeading at it, the head look-at for 5 to 7 s
   // (CTaskComplexSignalAtPed is a retail stub), the ROADCROSS gesture with CTX_GLOBAL_SHOCKED, then
   // CTaskSimpleGoToPoint back to where the ped started at a walk.
   // CreateStealCarBackSeq then CTaskComplexStealCar: a pause or a fist shake before trying the driver's door.
   // A player-owned seat only supports the approach, not the NPC takeover.
   let stealSpeed:number|undefined;
   if(p.stealBack){
    if(p.health<=0||p.down>0||p.flee>0||p.retaliate>0||p.gunReact||p.evade||p.carReact||p.fight||p.stagger>0){
     if(p.stealBack.entry&&p.escapeBoarding?.entry===p.stealBack.entry)this.cancelEscapeBoarding(p);
     p.stealBack=undefined;
    }
    else{
     const sb=p.stealBack;dx=0;dz=0;stealSpeed=0;
     switch(sb.phase){
      case 'pause':sb.time-=dt;if(sb.time<=0){sb.phase='go';sb.time=10;}break;
      case 'face':{const pp=sb.jacker();if(!pp){sb.phase='go';sb.time=10;break;}let delta=Math.atan2(pp.x-state.position.x,pp.z-state.position.z)-state.heading;delta=Math.atan2(Math.sin(delta),Math.cos(delta));const turn=p.headingChange*Math.PI/180*50*dt;state.heading+=Math.max(-turn,Math.min(turn,delta));
       if(Math.abs(delta)<=.2){sb.phase='shake';sb.time=p.view.hasReaction('fucku')?p.view.reactionDuration('fucku')??1.3:1.3;if(p.view.hasReaction('fucku'))p.view.playReaction('fucku');}break;}
      case 'shake':sb.time-=dt;if(sb.time<=0){sb.phase='go';sb.time=10;}break;
      case 'go':{
       if(sb.entry){
        const entry=this.stepDriverEntry(p,sb.entry,dt,cars);
        if(entry==='boarded'){this.remove(p);this.people.splice(index--,1);continue;}
        if(entry){({x:dx,z:dz,speed:stealSpeed}=entry);}
        else p.stealBack=undefined;
       }else{
        const c=sb.car.position(),tx=c.x-state.position.x,tz=c.z-state.position.z;sb.time-=dt;
        if(Math.hypot(tx,tz)<=2.5||sb.time<=0)p.stealBack=undefined;
        else{dx=tx;dz=tz;stealSpeed=p.runSpeed;}
       }
       break;
      }
     }
    }
   }
   // A group event can interrupt hangout tasks without removing members from the group.
   let hangoutSpeed:number|undefined;
   if(p.party&&p.health>0&&p.down===0){
    const leader=p.party.leader,alive=p.party.members.filter(m=>m.health>0);
    if(leader.health<=0||!this.people.includes(leader))this.leaveParty(leader);
    else if(p.flee<=0&&p.retaliate<=0&&!p.fight&&!p.gunReact&&!p.evade&&!p.carReact&&!p.attackWave){
     const h=leader.hangout;
     const facePoint=(x:number,z:number)=>{let delta=Math.atan2(x-state.position.x,z-state.position.z)-state.heading;delta=Math.atan2(Math.sin(delta),Math.cos(delta));const turn=p.headingChange*Math.PI/180*50*dt;state.heading+=Math.max(-turn,Math.min(turn,delta));return Math.abs(delta);};
     const faceToward=(t:Pedestrian)=>facePoint(t.actor.player.position.x,t.actor.player.position.z);
     // CGroupEventHandler::ComputeStareResponse: with the player inside eight units of the leader the party turns
     // on him for three to five seconds either side of a second, alternating standing still with turning to face.
     const pl=this.sim.player.position,lead=leader.actor.player.position;
     const stareNear=!p.gangLean&&this.sim.player.health>0&&(!h||h.phase!=='wander')&&stareInRange({x:lead.x,z:lead.z},{x:pl.x,z:pl.z});
     if(stareNear&&!p.stare&&!p.staredAt){
      p.stare={remaining:stareTimeoutSeconds(this.hangoutRandom),phase:'stand',time:stareStandSeconds(this.hangoutRandom)};p.staredAt=this.clock;
      // DoGangAbuseSpeech: the gang's line for the player, through the browser's threat vocal (the abuse banks are
      // not in the depot).
      if(gangAbuseContext({talkerIsGangster:p.gang!==undefined,targetIsPlayer:true}))this.onThreat?.(p,{...p.actor.player.position});
     }
     if(p.stare&&!stareNear)p.stare=undefined;
     if(p.staredAt!==undefined&&!stareNear&&this.clock-p.staredAt>10)p.staredAt=undefined;
     if(p.stare){
      dx=0;dz=0;hangoutSpeed=0;
      const phase=stepStare(p.stare,dt,facePoint(pl.x,pl.z)<=.2,this.hangoutRandom);
      if(phase==='done')p.stare=undefined;
      else{
       const clip=this.frameDue?stareTalkClip(this.hangoutRandom,stareNear,!!p.view.reactionName):undefined;
       if(clip&&p.view.hasReaction(clip))p.view.playReaction(clip);
       if(!p.look){p.lookTarget=undefined;p.look=startLookAt(this.clock*1000,500);}
      }
     }
     else if(p.gangLean){
      const lean=this.stepGangLean(p,facePoint);
      if(lean){dx=lean.dx;dz=lean.dz;hangoutSpeed=lean.speed;}
     }else if(p===leader&&h){
      if(h.phase==='stand'){dx=0;dz=0;hangoutSpeed=0;h.time-=dt;if(h.time<=0){const others=alive.filter(m=>m!==p);const m=others[Math.floor(this.hangoutRandom()*others.length)];if(m){h.phase='face';h.facing=m;}else h.time=5;}}
      else if(h.phase==='face'){dx=0;dz=0;hangoutSpeed=0;const f=h.facing;if(!f||!alive.includes(f)||faceToward(f)<=.2){if(this.hangoutRandom()<.05||alive.length<3){h.phase='wander';h.time=this.gangWanderSeconds();h.joinAfter=this.clock+5;}else{h.phase='stand';h.time=5;}}}
      // At a nearby path node the RANDOM allocator replaces the gang tasks, not the group's membership.
      else{h.time-=dt;if(h.time<=0){const q=p.actor.player.position,near=[p.target,p.previousNode].some(n=>!!n&&(n.position[0]-q.x)**2+(-n.position[1]-q.z)**2+(n.position[2]-q.y-PED_ORIGIN_HEIGHT)**2<2);
       if(near)this.startGangHangout(leader,alive.length);}}
      if(h===leader.hangout&&this.frameDue&&!p.frozen&&!p.air&&!p.drowning&&!this.hasScriptTask(p))this.scanGangLeader(p);
     }else if(h&&h.phase!=='wander'){dx=0;dz=0;hangoutSpeed=0;faceToward(leader);}
     if(p===leader&&!p.gangLean&&p.party&&h===leader.hangout&&h?.signalDelay!==undefined){
      h.signalDelay-=dt;
      if(h.signalDelay>0){dx=0;dz=0;hangoutSpeed=0;}
      else{
       h.signalDelay=undefined;
       const clip=this.handSignalClip(p,this.hangoutRandom);
       if(!p.view.reactionName&&p.view.hasReaction(clip))p.view.playReaction(clip);
      }
     }
     // The leader may look while running, but only visible peds start these gestures and looks.
     if(p.party&&!p.stare&&!p.gangLean&&(p===leader||h?.phase!=='wander')&&p.view.root.visible&&this.onScreen(p)){
      if(this.frameDue&&!p.look&&this.hangoutRandom()<.05){const others=alive.filter(m=>m!==p);const m=others[Math.floor(this.hangoutRandom()*others.length)];if(m){p.lookTarget=m;p.look=startLookAt(this.clock*1000,3000+Math.floor(this.hangoutRandom()*2000));}}
      if(this.frameDue&&!p.view.reactionName&&h?.signalDelay===undefined&&this.moveState(p)<PEDMOVE.run&&this.gangAnimsAllowed()){
       const draw=Math.floor(this.hangoutRandom()*500);
       if(draw>50&&draw<56){const clip='prtial_gngtlk'+'abcdefgh'[Math.floor(this.hangoutRandom()*8)];if(p.view.hasReaction(clip))p.view.playReaction(clip);}
       else if(draw===100&&p===leader&&h&&this.canHandSignal(p)&&p.view.hasReaction('gsign1')){
        h.signalDelay=Math.floor(this.hangoutRandom()*1500)/1000;
       }
      }
     }
    }
   }
   let investigateSpeed:number|undefined;
   if(p.investigate){
    // CTaskComplexInvestigateDeadPed finishes once its dead ped is gone (!m_deadPed): a culled body is not visited.
    if(p.health<=0||p.down>0||p.flee>0||p.retaliate>0||p.gunReact||p.evade||p.carReact||p.fight||p.stagger>0||!this.people.includes(p.investigate.body)){
     if(p.lookTarget===p.investigate.body)this.clearLookAt(p);
     p.investigate=undefined;
    }
    else{
     const inv=p.investigate,b=inv.body.actor.player.position,bx=b.x-state.position.x,bz=b.z-state.position.z;
     dx=0;dz=0;investigateSpeed=0;
     const face=(heading=Math.atan2(bx,bz),rate=1)=>{let delta=heading-state.heading;delta=Math.atan2(Math.sin(delta),Math.cos(delta));const turn=p.headingChange*Math.PI/180*50*dt*rate;state.heading+=Math.max(-turn,Math.min(turn,delta));return Math.abs(delta);};
     const shocked=()=>{inv.phase='shocked';inv.time=this.playRoadCross(p)||1.5;};
     switch(inv.phase){
      case 'stand':inv.time-=dt;if(inv.time<=0)inv.phase='go';break;
      case 'go':{
       const q=state.position,target=inv.target=this.corpseApproach(q,b,inv.target);
       const tx=target.x-q.x,tz=target.z-q.z,d=Math.hypot(tx,tz);
       if(d<.5&&Math.abs(target.y-q.y)<2){inv.phase='face';inv.heading=Math.atan2(bx,bz);}
       else{dx=tx;dz=tz;investigateSpeed=d>=2?p.runSpeed:p.walkSpeed;}
       break;
      }
      case 'face':if(face(inv.heading,.5)<=.2){
       p.lookAt=undefined;p.lookAtAttractor=false;p.lookTarget=inv.body;p.look=startLookAt(this.clock*1000,inv.lookMs);
       if(!this.gangAnimsAllowed()){shocked();break;}
       // SignalAtPed requests an equal-priority 5 s look and pauses before DoHandSignal.
       p.look.endTime=this.clock*1000+5000;
       inv.phase='look';inv.time=Math.floor(this.deadPedRandom()*2000)/1000;
      }break;
      case 'look':
       face();inv.time-=dt;
       if(inv.time<=0){
        if(!this.onScreen(p)||!this.canHandSignal(p)){shocked();break;}
        inv.phase='signal';inv.time=Math.floor(this.deadPedRandom()*1500)/1000;
       }
       break;
      case 'signal':
       face();inv.time-=dt;
       if(!this.onScreen(p)){shocked();break;}
       if(inv.time<=0){
        if(inv.signalClip){shocked();break;}
        const clip=this.handSignalClip(p,this.deadPedRandom);
        if(!p.view.hasReaction(clip)&&this.catalog)p.view.installReactions(this.catalog.gangClips,true);
        const duration=p.view.reactionDuration(clip);
        if(duration===undefined){shocked();break;}
        inv.signalClip=clip;inv.time=duration;p.view.playReaction(clip);
       }
       break;
      case 'shocked':inv.time-=dt;if(inv.time<=0)inv.phase='back';break;
      case 'back':{const tx=inv.start.x-state.position.x,tz=inv.start.z-state.position.z;if(Math.hypot(tx,tz)<=.5){if(p.lookTarget===inv.body)this.clearLookAt(p);p.investigate=undefined;}else{dx=tx;dz=tz;investigateSpeed=p.walkSpeed;}break;}
     }
    }
   }
   const disturbance=this.stepDisturbance(p,dt);
   if(disturbance){dx=disturbance.x;dz=disturbance.z;investigateSpeed=disturbance.speed;}
   const reactingToGun=!!p.gunReact&&!p.officer;
   const runOverSpeed=this.stepGetRunOver(p,dt);
   const crossingSpeed=runOverSpeed===undefined&&!reactingToGun&&p.crossing&&!p.order&&!holdingEventPose?this.stepCrossing(p,dt):undefined;
   const reactSpeed=runOverSpeed??crossingSpeed??(reactingToGun&&p.gunReact?this.stepGunReact(p,dt):undefined);
   if(reactingToGun&&!p.gunReact&&p.flee>0&&p.retaliate<=0&&p.down===0)fleeing=true;
   const directFlee=p.onFire<=0?p.fleePlayer?.direct:undefined;
   const recoveringFromDirectFlee=directFlee?.phase==='lookAround'||directFlee?.phase==='tired';
   if(fleeing&&directFlee){
    dx=recoveringFromDirectFlee?0:directFlee.target.x-state.position.x;
    dz=recoveringFromDirectFlee?0:directFlee.target.z-state.position.z;
   }else if(fleeing){
    const threat=p.fleeFrom??this.sim.player.position,tracked=p.onFire<=0?p.fleePlayer?.tracked:undefined;
    const direction=tracked&&wanderDirVector(tracked.direction);
    const ax=direction?.x??state.position.x-threat.x,az=direction?-direction.y:state.position.z-threat.z,node=this.fleeNode(p,ax,az,tracked?.path);
    if(node){dx=node.x-state.position.x;dz=node.z-state.position.z;}else{dx=ax;dz=az;}
   }
   // A sweep can stop CJ with zero applied speed. For contact within the controller's skin alone, check the
   // approach along the normal as CPhysical::ApplyCollision does, so separating capsules don't count as a bump.
   if(!p.officer&&p.health>0&&p.down===0&&p.bumpCooldown<=0&&p.collider.isEnabled()&&this.sim.player.health>0&&this.sim.playerCollider.isEnabled()){
    const pp=this.sim.player.position,px=pp.x-state.position.x,pz=pp.z-state.position.z,lastMove=this.sim.lastMove;
    const mobile=!this.sim.playerFrozen&&!this.sim.playerHeld;
    const swept=mobile&&lastMove.hits.includes(p.collider.handle);
    const playerSpeed=mobile?Math.max(this.sim.player.speed,swept?Math.hypot(lastMove.velocity.x,lastMove.velocity.z):0):0;
    const pedSpeed=p.frozen?0:state.speed,near=(playerSpeed>.5||pedSpeed>.5)&&px*px+pz*pz<1.21;
    const normal=near&&!swept?p.collider.contactCollider(this.sim.playerCollider,Math.max(p.controller.offset(),this.sim.character.offset()))?.normal1:undefined;
    const playerClosing=normal&&mobile?-(lastMove.velocity.x*normal.x+lastMove.velocity.z*normal.z):0;
    const pedClosing=normal?pedSpeed*(Math.sin(previousHeading)*normal.x+Math.cos(previousHeading)*normal.z):0;
    if(near&&(swept||playerClosing+pedClosing>1e-4)){
     p.bumpCooldown=2;
     // The player's side is reversed: he may stagger toward the ped (ComputePedHitSide is a stub, so the side is
     // where the ped is). His BUMP line needs speech banks the depot lacks; AnnoyPlayerPed's temper has no reader here.
     const ph=this.sim.player.heading;
     const response=playerCollisionWithPedResponse({
      player:playerSpeed<.1?PEDMOVE.still:playerSpeed<3?PEDMOVE.walk:playerSpeed<7?PEDMOVE.run:PEDMOVE.sprint,victim:this.moveState(p),
      inFront:-px*Math.sin(ph)-pz*Math.cos(ph)>=0,behindVictim:px*Math.sin(state.heading)+pz*Math.cos(state.heading)>0,
      playerDefend:NATIVE_PLAYER_DEFEND_MULT,victimDefend:p.defendMult,follower:p.follow});
     if(response.stagger){const view=this.playerView(),clip=(['hit_front','hit_l','hit_back','hit_r'] as const)[browserLocalDirection(ph,-px,-pz)];if(view&&!view.reactionName&&view.hasReaction(clip))view.playReaction(clip);}
     // The ped's side (EventHandler 0x4BE7D0 and 0x4BDB80) is a stub: a moving player shoves it aside, it turns to
     // face him, and hotheads swing back (authored). No crime.
     if(playerSpeed>.5&&(swept||playerClosing>1e-4)){
      const push=2/Math.max(.3,Math.hypot(px,pz));
      p.impulse.x+=-px*push;p.impulse.z+=-pz*push;
      state.heading=Math.atan2(px,pz);
      // Only when ComputePlayerCollisionWithPedResponse finds the ped annoyed (AnnoyPlayerPed), and never a recruit in
      // formation, whom the bump leaves with the BUMP line alone.
      if(p.temper>=60&&!p.follow&&response.annoy){p.retaliate=Math.max(p.retaliate,4);p.flee=0;}
     }
    }
   }
   // Bystander event responses that hold the ped in place.
   let reactionHold=recoveringFromDirectFlee?0:undefined;
   if(p.gunAimPose){
    const pose=p.gunAimPose;
    const active=p.health>0&&p.down===0&&p.flee<=0&&p.retaliate<=0&&!p.order&&p.event?.type===EVENT.gunAimedAt&&!p.evade&&!p.carReact;
    if(active){pose.remaining-=dt;dx=0;dz=0;reactionHold=0;}
    if(!active||pose.remaining<=0){
     p.gunAimPose=undefined;
     if(p.view.reactionName===pose.clip)p.view.clearReaction();
    }
   }
   if(p.duckTimer!==undefined){
    if(p.health<=0||p.down>0||p.flee>0||p.retaliate>0||p.order){p.duckTimer=undefined;if(p.order?.kind!=='duckFor')state.crouched=false;}
    else{p.duckTimer-=dt;dx=0;dz=0;reactionHold=0;if(p.duckTimer<=0){p.duckTimer=undefined;state.crouched=false;}}
   }
   if(p.turnToFace){
    const source=p.turnToFace.source;
    if(p.health<=0||p.down>0||p.flee>0||p.retaliate>0||p.order||source&&!this.people.includes(source))p.turnToFace=undefined;
    else{
     const at=source?.actor.player.position??this.sim.player.position;
     dx=0;dz=0;reactionHold=0;
     if(!p.view.gettingHit){
      const turned=achieveHeadingStep(state.heading,Math.atan2(at.x-state.position.x,at.z-state.position.z),p.headingChange,dt);
      state.heading=turned.heading;if(turned.done)p.turnToFace=undefined;
     }
    }
   }
   // CPedAcquaintanceScanner (iOS 0x1003564f4, 0x1003566e8): scans for hated targets (both the player and other peds,
   // such as rival gangs or Grove vs cops while wanted) on the 500 ms / 3000 ms timer.
   const killTaskPaused=p.order?.kind==='killPed'&&p.order.safePauseUntil!==undefined;
   if(!killTaskPaused&&!p.officer&&p.health>0&&p.down===0){
    const t=this.sim.player.position,d=Math.hypot(t.x-state.position.x,t.z-state.position.z);
    if(p.mission&&p.gang===undefined)this.scanMissionEnemies(p,dt);
    if(p.gang!==undefined&&!p.follow&&!p.turfFoe&&p.retaliate<=0&&p.flee<=0){
     p.acquaintanceScan=(p.acquaintanceScan??this.turfRandom()*ACQUAINTANCE_FIRST_SCAN_SECONDS)-dt;
     if(p.acquaintanceScan<=0){
      p.acquaintanceScan=ACQUAINTANCE_SCAN_SECONDS;
      const canScan=!p.mission||allowsScriptThreatScan(p.threatScanner,false,p.threatScanner?.duringScriptTask===true&&this.hasScriptTask(p));
      if(canScan){
       if(this.sim.player.health>0&&this.regardForPlayer(p)===ACQUAINTANCE_HATE&&this.seesForAcquaintance(p,state.heading,d)){
        p.acquaintanceScan=ACQUAINTANCE_RAISED_SCAN_SECONDS;
        if(CHEATS.isActive('bounty')||this.turfRandom()<TURF_KILL_THREATS_CHANCE){
         for(const m of p.party?.members??[p])if(m.health>0&&!m.officer){m.turfFoe=true;this.giveStartOfFightWeapon(m);}
        }
       }else if(!p.mission){
        // Rival gangs (ped.dat GANGx Hate GANGy) and wanted-time Grove vs Cops (GANG2 Hate COP).
        const myTable=p.acquaintance??this.pedTypeTable(pedTypeName(p)),hateMask=myTable.get(ACQUAINTANCE_HATE);
        if(hateMask){
         let bestFoe:Pedestrian|undefined,bestD=GANG_SEEING_RANGE;
         for(const o of this.people){
          if(o===p||o.health<=0||o.down>0||o.mission||p.party&&o.party===p.party)continue;
          const ot=nativePedType(pedTypeName(o));if(ot===undefined||(hateMask&(1<<ot))===0)continue;
          const od=Math.hypot(o.actor.player.position.x-state.position.x,o.actor.player.position.z-state.position.z);
          if(od<bestD&&this.seesForAcquaintance(p,state.heading,od,o)){bestD=od;bestFoe=o;}
         }
         if(bestFoe){
          p.acquaintanceScan=ACQUAINTANCE_RAISED_SCAN_SECONDS;
          const foeHasGun=bestFoe.officer?bestFoe.copWeapon==='pistol':this.holdsGun(bestFoe);
          if(this.turfRandom()<TURF_KILL_THREATS_CHANCE){
           const group=p.party?.members??[p];
           const appropriate=!foeHasGun||group.some(m=>m.health>0&&this.holdsGun(m));
           if(appropriate)for(const m of group)if(m.health>0&&!m.officer&&m.retaliate<=0)this.killPedOnFoot(m,bestFoe,EVENT.acquaintancePedHate);
          }
         }
        }
       }
      }
     }
    }
    // CTaskComplexKillPedOnFoot holds until the player gets clear of it.
    // SET_EVERYONE_IGNORE_PLAYER also interrupts a street fight already in progress.
    // Keep rival targets and explicit mission orders, which have their own task lifetime.
    const ignorePlayer=this.law?.native.everybodyBackOff;
    if(p.turfFoe&&(ignorePlayer||d>PED_SEEING_RANGE*4))p.turfFoe=false;
    if(ignorePlayer&&!p.foe&&!p.order){
     p.retaliate=0;p.fight=undefined;p.pistolWhip=undefined;p.taunt=undefined;
    }
    if(!ignorePlayer&&(p.attackWave||p.warFoe||p.turfFoe)){
     if(p.retaliate<=0)this.giveStartOfFightWeapon(p);
     this.checkStandingOnEntityPistol(p,undefined);
     p.retaliate=Math.max(p.retaliate,2);p.flee=0;
     if(!p.event)p.event={type:EVENT.acquaintancePedHate};
    }
   }
   // Out of ammo fallback (CTaskComplexKillPedOnFoot::ControlSubTask 0x626709): switch to melee instead of freezing.
   if(!p.officer&&p.weapon&&this.holdsGun(p)&&p.totalAmmo!==undefined&&p.totalAmmo<=0&&(p.retaliate>0||p.order?.kind==='killPed')){
    this.clearWeapon(p,p.weapon.info.type);
   }
   // Armed turf gangs stand and shoot instead of brawling (escalated pursuit).
   let gunHold:number|undefined,gunEngaged=false,gunHeading:Vector3|undefined;
   let gunMoveControl:Simulation['player'] extends never?never:{aimWithArm:boolean;moveAim:boolean;moveFire:boolean;firing:boolean;moveSpeed:number;gangStand?:boolean}|undefined;
   let gunBackup=false;
   let spot:ReturnType<WorldPedestrians['spotTarget']>|undefined;
   const pedUsesGangStand=(ped:Pedestrian)=>ped.officer||ped.gang!==undefined&&ped.gang<9;
   const poseForGun=(ped:Pedestrian,weapon:NonNullable<Pedestrian['weapon']>)=>{
    const crouched=ped.actor.player.crouched&&hasWeaponFlag(weapon.info,WEAPON_FLAG.crouchFire);
    const loop=crouched?weapon.info.loop2:weapon.info.loop;
    const clip=crouched&&ped.view.hasReaction('police_crouch_fire')?'police_crouch_fire':'police_fire';
    ped.view.setWeaponPose(clip,loop.start);
   };
   const gunMoveFor=(ped:Pedestrian,weapon:NonNullable<Pedestrian['weapon']>)=>({
    aimWithArm:hasWeaponFlag(weapon.info,WEAPON_FLAG.aimWithArm),
    moveAim:hasWeaponFlag(weapon.info,WEAPON_FLAG.moveAim),
    moveFire:hasWeaponFlag(weapon.info,WEAPON_FLAG.moveFire),
    firing:!!ped.gunState?.active&&!(ped.gunState?.reload>0),
    moveSpeed:weapon.info.moveSpeed,
    gangStand:pedUsesGangStand(ped),
   });
   // CTaskComplexKillPedOnFoot aims at its threat (TaskAllocatorKillThreatsBasic hands a group member the leader's
   // attacker): a retaliating ped's live foe, otherwise the player. A follower never turns its gun on him.
   const gunFoe=p.retaliate>0&&p.foe&&p.foe.health>0?p.foe:undefined;
   // CTaskComplexSeekEntityAiming aims (ControlGun AIM) standing, or seeking within its aim radius; out of it, its gun
   // is put away (END_LEISURE).
   const seekAim=p.order?.kind==='seekAiming'?p.order:undefined;
   const seekAimHolder=seekAim&&(seekAim.target?seekAim.target.actor.player:this.sim.player);
   const seekAiming=!!seekAim&&!!seekAimHolder&&(seekAim.phase==='stand'||Math.hypot(seekAimHolder.position.x-state.position.x,seekAimHolder.position.z-state.position.z)<seekAim.aimRadius);
   const gunOrder=p.order?.kind==='gunAt'||p.order?.kind==='goToPointShooting'&&p.order.aimBranch!=='walk'||seekAiming&&p.order?.kind==='seekAiming'?p.order:undefined;
   const carAttack=p.order?.kind==='destroyCar'&&!p.order.melee?p.order:undefined;
   const carToShoot=carAttack?.phase==='attack'?this.resolveScriptVehicle?.(carAttack.vehicle)?.entity():undefined;
   const fleeShooting=fleeing&&p.health>0?p.fleePlayer?.shooting:undefined;
   const fleeDriveUp=fleeShooting&&!fleeShooting.entry?this.stepFleeVehicleApproach(p,fleeShooting,dt):undefined;
   const fleeEntry=fleeShooting?.entry?this.stepDriverEntry(p,fleeShooting.entry,dt,cars):undefined;
   if(fleeShooting&&!fleeEntry)fleeShooting.entry=undefined;
   if(fleeEntry==='boarded'){this.remove(p);this.people.splice(index--,1);continue;}
   if(fleeShooting){
    if(fleeEntry)({x:dx,z:dz}=fleeEntry);
    else if(!fleeDriveUp)this.stepFleeShooting(p,fleeShooting,dt);
    else ({x:dx,z:dz}=this.roundCarsFrom(state.position,fleeDriveUp.approach.point,cars,fleeDriveUp.approach.vehicle));
    if(p.weapon&&p.gunState&&this.holdsGun(p)){
     const source=fleeShooting.source,at=source?.actor.player.position??this.sim.player.position;
     const vehicle=fleeDriveUp?.approach.vehicle.car.body,vehicleAt=vehicle?.translation();
     spot=vehicleAt?this.spotTarget(p,{...vehicleAt,y:vehicleAt.y-1},cars,undefined,vehicle):this.spotTarget(p,at,cars,source);
     gunEngaged=!fleeEntry&&hasWeaponFlag(p.weapon.info,WEAPON_FLAG.aimWithArm)&&(!!vehicle||(source?.health??this.sim.player.health)>0)&&spot.visible&&spot.distance<p.weapon.info.weaponRange;
     if(gunEngaged&&(fleeDriveUp||fleeShooting.phase==='burst'||fleeShooting.shotsLeft>0)){
      if(fleeDriveUp&&this.frameDue&&fleeDriveUp.approach.command.shotsLeft===0&&!p.gunState.reload&&Math.random()<1/64)fleeDriveUp.approach.command.shotsLeft=1;
      poseForGun(p,p.weapon);this.aimGun(p,spot.offset,spot.aim);
     }
     else{p.view.setWeaponAim();p.view.setWeaponPose();}
    }
   }else if(destroyCarTargetActive(carToShoot)&&this.holdsGun(p)&&p.health>0&&p.down===0&&!p.officer){
    // CTaskSimpleGunControl on the car: face it and fire at its middle (spotTarget aims a unit above what it is given).
    const c=carToShoot.car.body.translation();spot=this.spotTarget(p,{x:c.x,y:c.y-1,z:c.z},cars,undefined,carToShoot.car.body);
    gunHeading=spot.offset;
    poseForGun(p,p.weapon!);this.aimGun(p,spot.offset,spot.aim);gunHold=0;
    gunEngaged=spot.distance<p.weapon!.info.weaponRange;
    if(!state.crouched)gunMoveControl=gunMoveFor(p,p.weapon!);
   }else if(gunOrder&&this.holdsGun(p)&&p.health>0&&p.down===0&&!p.officer){
    // A script's gun task: the point itself (spotTarget aims a unit above what it is given), or the ped's body.
    const point=gunOrder.kind==='gunAt'||gunOrder.kind==='goToPointShooting'?gunOrder.point:undefined;
    const at=point?{...point,y:point.y-1}:gunOrder.target?gunOrder.target.actor.player.position:this.sim.player.position;
    spot=this.spotTarget(p,at,cars,gunOrder.target);
    // Standing, the ped turns to what it aims at; on the move it keeps its heading and aims the gun.
    const standingOrder=gunOrder.kind==='gunAt'||gunOrder.kind==='seekAiming'&&gunOrder.phase==='stand';
    if(standingOrder)gunHeading=spot.offset;
    poseForGun(p,p.weapon!);this.aimGun(p,spot.offset,spot.aim);if(standingOrder){gunHold=0;if(!state.crouched)gunMoveControl=gunMoveFor(p,p.weapon!);}
    const alive=gunOrder.target?gunOrder.target.health>0:gunOrder.kind==='gunAt'&&gunOrder.point?true:this.sim.player.health>0;
    // Aiming alone (CTaskComplexGoToPointAiming, CTaskComplexSeekEntityAiming) never fires.
    const fires=gunOrder.kind==='goToPointShooting'?!gunOrder.aimOnly:gunOrder.kind==='gunAt'&&gunOrder.fire;
    gunEngaged=fires&&alive&&spot.distance<p.weapon!.info.weaponRange;
   }else if(carAttack){
    p.view.setWeaponAim();p.view.setWeaponPose();
   }else if(!killTaskPaused&&!p.officer&&this.holdsGun(p)&&p.health>0&&p.down===0&&(gunFoe||!p.follow&&this.sim.player.health>0)){
    spot=this.spotTarget(p,gunFoe?gunFoe.actor.player.position:this.sim.player.position,cars,gunFoe);
    p.view.setWeaponAim();p.view.setWeaponPose();
    const hostile=!!gunFoe||p.retaliate>0||!!p.turfFoe;
    const fight=p.gunFight??={shooting:false,lastAttack:-Infinity},range=p.weapon!.info.targetRange,d=spot.distance;
    if(!hostile||!spot.visible)fight.shooting=false;
    // CTaskComplexKillPedOnFootArmed: fire from a quarter of the target range at once, or from half of it once two
    // seconds have passed since the last attack or the player comes toward the ped (his speed against its forward);
    // stop at the full range, or past half once two seconds have gone without an attack.
    else if(!fight.shooting){
     const v=this.sim.player,coming=!gunFoe&&(v.position.x-v.previous.x)*Math.sin(state.heading)+(v.position.z-v.previous.z)*Math.cos(state.heading)<0;
     fight.shooting=!!p.flags?.stayInSamePlace||d<=range/4||d<=range/2&&(this.clock-fight.lastAttack>=2||coming);
    }else if(d>=range||!p.flags?.stayInSamePlace&&d>=range/2&&this.clock-fight.lastAttack>=2)fight.shooting=false;
    gunEngaged=fight.shooting&&d<p.weapon!.info.weaponRange;
    if(p.pistolWhip){this.stepNpcPistolWhip(p,dt);gunHold=0;gunEngaged=false;}
    else if(gunEngaged){
     // CTaskSimpleGunControl::ProcessPed (0x6257A1): pistol whip instead of shooting a standing target within 1 m.
     const readyForBurst=!p.gunState?.reload&&!(p.gunState?.pause&&p.gunState.pause>0);
     if(readyForBurst&&this.canNpcPistolWhip(p,gunFoe)){
      const clip=state.crouched?'gun_butt_crouch':'gun_butt';
      if(p.view.hasReaction(clip)){
       p.view.setWeaponAim();p.view.setWeaponPose();p.view.playMeleeReaction(clip);
       p.pistolWhip={time:0,struck:false,duration:p.view.reactionDuration(clip)??.65,crouched:state.crouched,target:gunFoe};
       gunHold=0;gunEngaged=false;
      }
     }
     if(gunEngaged){
      poseForGun(p,p.weapon!);this.aimGun(p,spot.offset,spot.aim);gunHold=0;gunHeading=spot.offset;
      if(!state.crouched){
       gunMoveControl=gunMoveFor(p,p.weapon!);
       // CTaskSimpleGunControl::ProcessPed (0x625836): back up when target is within sqrt(6) (~2.45 m).
       if(!p.flags?.stayInSamePlace&&!p.frozen&&d*d<6&&(!p.gunState?.active||hasWeaponFlag(p.weapon!.info,WEAPON_FLAG.moveFire)))gunBackup=true;
      }
     }
    }
    // Out of shooting reach, TASK_COMPLEX_SEEK_ENTITY closes on the player, unless the ped keeps its place.
    else if(hostile&&spot.visible&&p.retaliate<=0&&!p.loiter){dx=this.sim.player.position.x-state.position.x;dz=this.sim.player.position.z-state.position.z;gunHold=p.runSpeed;}
   }
   // CTaskComplexDestroyCarMelee's fighting control: fists on the car's nearest face, closing on it first.
   const carMeleeOrder=p.order?.kind==='destroyCar'&&p.order.melee?p.order:undefined;
   if(carMeleeOrder?.face&&p.health>0&&p.down===0)this.stepCarBrawl(p,carMeleeOrder.vehicle,carMeleeOrder.face,dt);
   // Street retaliation: victims trade punches or melee swings with their enemy (CTaskComplexFight).
   // Crew share the player's enemies; everyone else answers the player.
   if(!killTaskPaused&&!carMeleeOrder&&!p.officer&&p.retaliate>0&&p.health>0&&p.down===0&&!p.evade&&!p.pistolWhip&&(gunFoe||this.sim.player.health>0)){
     const foe=p.foe&&p.foe.health>0?p.foe:undefined;
     if(!foe)p.foe=undefined;
     if(p.follow&&!foe){
       // No enemy: fall through to the wedge below.
     }else{
     const target=foe?foe.actor.player.position:this.sim.player.position;
     dx=target.x-state.position.x;dz=target.z-state.position.z;
     // CTaskComplexKillPedOnFootMelee with its target in the water: turn to face it and shake a fist
     // (CTaskSimpleShakeFist, FUCKU), stand still 2 s, and again while it stays in.
     if(!foe&&!gunEngaged&&this.sim.player.swimming){p.fight=undefined;this.stepShoreTaunt(p,dx,dz,dt);}
     else{
      p.taunt=undefined;
      if(gunEngaged)p.fight=undefined;
      else if(p.fight||p.frozen||p.flags?.stayInSamePlace||Math.hypot(dx,dz)<=MELEE_SEEK_REACH)this.stepBrawl(p,foe,dt);
     }
     }
   }
   let policeSpeed:number|undefined;
    // Recruited crew hold a loose wedge behind the player on foot and ride
    // passenger seats (front-right plus rear bench) when the mark drives.
   let followSpeed:number|undefined;
   // A script's ped follows only while the script has no task of its own running on it: the group's task sits under
   // the primary one (CPedIntelligence's TASK_PRIMARY_PRIMARY over the group's default).
   if(p.follow&&!p.officer&&p.health>0&&p.down===0&&!(p.mission&&this.hasScriptTask(p))){
    {
     const ride=[...cars].find(c=>c.occupied);
     const pp=ride?ride.car.body.translation():this.sim.player.position;
     const gap=Math.hypot(pp.x-state.position.x,pp.y-state.position.y,pp.z-state.position.z);
     if(this.sim.player.health>0&&p.retaliate<=0&&p.seatTarget){
      // Running to its seat in the player's car (ComputeResponseLeaderEnteredCar's RUN).
      dx=p.seatTarget.x-state.position.x;dz=p.seatTarget.z-state.position.z;followSpeed=p.runSpeed;
     }
     else if(this.sim.player.health>0&&p.retaliate<=0){
      const playerWalking=this.sim.player.moveBlend>0;
      const step:{dx:number;dz:number;speed:number;face?:{x:number;z:number}}=this.playerGroupAllocator==='followLimited'?this.formationFollower(p,pp,ride,this.sim.player.speed<.1,dt):this.gangFollower(p,pp,!ride&&playerWalking,dt);
      dx=step.dx;dz=step.dz;followSpeed=step.speed;
      // A straight seek to the opposite side of a stopped leader can keep pushing his capsule ahead of the follower.
      if(!ride&&!playerWalking&&followSpeed>0&&gap<3&&this.sim.player.grounded&&this.sim.playerCollider.isEnabled()){
       const from=state.position,target={x:from.x+dx,z:from.z+dz};
       const waypoint=walkRoundFootprint(from,target,{center:pp,forward:{x:0,z:1},halfLength:.3,halfWidth:.3},.45,
        (start,end)=>this.fixedBetween(start,end,from.y+.5));
       if(waypoint){dx=waypoint.x-from.x;dz=waypoint.z-from.z;}
      }
      // CTaskSimpleAchieveHeading under the turn to face: half the ped's heading change rate, done within 0.2 rad.
      if(step.face){const turned=achieveHeadingStep(state.heading,Math.atan2(step.face.x-state.position.x,step.face.z-state.position.z),p.headingChange,dt);state.heading=turned.heading;if(turned.done)p.followFace=undefined;}
     }
    }
   }
   if(p.officer){
    p.flash=Math.max(0,p.flash-dt);p.view.setWeaponAim();p.view.setWeaponPose();let engaged=false;
    const law=this.law!,onFoot=this.sim.playerCollider.isEnabled()&&this.sim.playerBody.isEnabled();
    const activeArrest=this.activePursuitArrest(p);
    if(p.arrest>0&&!law.arrested){p.arrest=0;if(p.view.reactionName==='arrestgun')p.view.clearReaction();}
    // Clear finished CTaskComplexKillCriminal targets (dead, deleted, or superseded by a player pursuit).
    this.stepCopCriminalTask(p);
    const crimTarget=p.criminalTarget;
    const target=crimTarget?crimTarget.actor.player.position:this.sim.player.position;
    const {eye,aim,offset,distance,visible}=this.spotTarget(p,target,cars,crimTarget);
    // CTaskComplexPolicePursuit::ControlSubTask re-runs SetWeapon while its subtask is the arrest.
    // SWAT/FBI/Army have no nightstick (hasNightstick === false), so they keep their primary gun even at 1 star.
    if(law.level&&activeArrest)p.copWeapon=policePursuitWeapon({current:p.copWeapon,wantedLevel:law.level,playerHoldsGun:this.playerArmed(),playerOnEntity:this.sim.playerStandingOnEntity,arresting:p.arrest>0,hasNightstick:p.hasNightstick});
    // CTaskComplexKillPedOnFoot::CreateFirstSubTask (0x62B591): player standing still on a vehicle/entity draws pistol.
    if(law.level&&activeArrest)this.checkStandingOnEntityPistol(p,undefined);
    const exitAmbush=p.order?.kind==='killPed'&&p.order.exitAmbush&&!law.native.everybodyBackOff&&!!law.level&&!law.arrested;
    // The roadblock script command overrides the initial still wander, independently of wanted level.
    const roadblockCop=!!p.crew?.roadblock,roadblockAttack=roadblockCop&&p.order?.kind==='killPed'&&p.order.safePauseUntil===undefined&&!law.arrested;
    const zoneGuard=!!p.cullZoneGuard&&!this.hasScriptTask(p),stationaryCop=roadblockCop||zoneGuard;
    const scriptedAttack=exitAmbush||roadblockAttack||zoneGuard&&!!law.level&&!law.native.backOff&&!law.arrested;
    if(roadblockAttack||roadblockCop&&this.pursuers.has(p))p.copWeapon='pistol';
    const gunAllowed=p.copWeapon==='pistol'&&!law.arrested;
    if(p.chase){const t=p.chase.target;if(p.goTo||crimTarget||this.hasScriptTask(p)||t.health<=0||!this.people.includes(t))this.clearCopSeek(p);}
    // CTaskComplexWanderCop::ScanForStuff every 50 ms while the cop wanders (no pursuit, no crew errand): car alarms
    // and stolen cop cars every scan, criminals in sight at most every 30 s. The event's seek overrides wander.
    if(!p.goTo&&!p.chase&&!p.pursuitCarSeek&&!p.loiter&&!zoneGuard&&!this.hasScriptTask(p)&&!activeArrest&&!crimTarget&&!fleeing&&!holdingEventPose&&p.health>0&&p.down===0){
     p.copScan+=dt;
     if(p.copScan>=.05){p.copScan=0;this.lookForCarAlarms(p);this.lookForStolenCopCars();if(this.clock>=p.criminalsAt)this.lookForCriminals(p);}
    }
     if(fireEscape){p.arrest=0;p.fight=undefined;}
     else if(p.goTo&&p.down===0){const gx=p.goTo.x-state.position.x,gz=p.goTo.z-state.position.z;if(p.goTo.arrive!==undefined&&Math.hypot(gx,gz)<=p.goTo.arrive)p.goTo=undefined;else{dx=gx;dz=gz;policeSpeed=p.goTo.walk?p.walkSpeed:p.runSpeed;p.arrest=0;p.fight=undefined;}}
      else if((scriptedAttack||law.level&&activeArrest)&&state.health>0&&p.health>0&&p.down===0&&this.sim.player.health>0){
       if(law.level&&visible&&distance<45)law.see(target);
       const doorArrest=!scriptedAttack&&!onFoot&&!law.arrested?this.stepCarArrest(p,dt,cars,visible,distance):undefined;
       if(law.arrested){
        // CTaskComplexArrestPed: while the suspect is being arrested the other cops seek it to
        // 4 units; the arresting cop stays on its ARRESTgun clip.
        p.fight=undefined;
        if(p.arrest>0){policeSpeed=0;state.heading=Math.atan2(offset.x,offset.z);}
        else{({dx,dz}=this.seekStep(p,target,dt));policeSpeed=Math.hypot(dx,dz)>4?p.runSpeed:0;}
       }else if(doorArrest){
        ({dx,dz,speed:policeSpeed}=doorArrest);
       }else if(!scriptedAttack&&onFoot&&visible&&copCanArrest({cop:state.position,suspect:target,suspectFalling:this.playerCanBeArrestedOnFoot(),up:'y'})){
        policeSpeed=0;state.heading=Math.atan2(offset.x,offset.z);this.arrestPlayer(p);
       }else if(!scriptedAttack&&onFoot&&visible&&this.playerCanBeArrestedOnFoot()){
        // The suspect is falling but out of reach: ControlSubTask swaps the attack for
        // CTaskComplexSeekEntity, so the cop runs in to arrest rather than shoot.
        p.fight=undefined;({dx,dz}=this.seekStep(p,target,dt));policeSpeed=Math.hypot(dx,dz)>2?p.runSpeed:0;
       }else if(p.copWeapon==='nightstick'||exitAmbush&&p.copWeapon==='unarmed'){
        // CTaskComplexKillPedOnFootMelee closes to its seek radius before swinging.
        const chase=visible?target:law.lastKnown??target;
        ({dx,dz}=this.seekStep(p,chase,dt));
        const inRange=Math.hypot(offset.x,offset.z)<=MELEE_SEEK_REACH;
        policeSpeed=(visible?!inRange:Math.hypot(dx,dz)>MELEE_SEEK_REACH)?p.runSpeed:0;
        if(onFoot&&(inRange||p.fight)&&(p.copWeapon==='nightstick'?this.stepNightstick(p,visible,dt):visible&&this.stepBrawl(p,undefined,dt)))policeSpeed=0;
       }else{
        p.fight=undefined;
        const fight=p.gunFight??={shooting:false,lastAttack:-Infinity},range=p.weapon?.info.targetRange??12;
        if(!gunAllowed||!visible)fight.shooting=false;
        else if(!fight.shooting){
         const v=this.sim.player,coming=(v.position.x-v.previous.x)*Math.sin(state.heading)+(v.position.z-v.previous.z)*Math.cos(state.heading)<0;
         fight.shooting=stationaryCop||!!p.flags?.stayInSamePlace||distance<=range/4||distance<=range/2&&(this.clock-fight.lastAttack>=2||coming);
        }else if(distance>=range||!stationaryCop&&!p.flags?.stayInSamePlace&&distance>=range/2&&this.clock-fight.lastAttack>=2)fight.shooting=false;
        const chase=law.lastKnown??target;({dx,dz}=this.seekStep(p,chase,dt));
        policeSpeed=fight.shooting||!visible&&Math.hypot(dx,dz)<2?0:p.runSpeed;
       }
     if(stationaryCop&&!p.goTo&&policeSpeed!==undefined&&!law.arrested&&!doorArrest)policeSpeed=0;
     // CRoadBlocks::GenerateRoadBlockPedsForCar (RoadBlocks.cpp:362): bCrouchWhenShooting crouches behind cover.
     if(roadblockCop&&p.crouchWhenShooting&&p.weapon&&hasWeaponFlag(p.weapon.info,WEAPON_FLAG.crouchFire)){
      state.crouched=gunAllowed&&!doorArrest&&!law.arrested&&visible&&distance<p.weapon.info.weaponRange&&policeSpeed===0;
     }
     if(p.pistolWhip){this.stepNpcPistolWhip(p,dt);policeSpeed=0;engaged=false;}
     else if(gunAllowed&&!doorArrest&&!law.arrested&&visible&&p.weapon&&distance<p.weapon.info.weaponRange&&policeSpeed===0){
      const readyForBurst=!p.gunState?.reload&&!(p.gunState?.pause&&p.gunState.pause>0);
      if(readyForBurst&&onFoot&&this.canNpcPistolWhip(p,undefined)){
       const clip=state.crouched?'gun_butt_crouch':'gun_butt';
       if(p.view.hasReaction(clip)){
        p.view.setWeaponAim();p.view.setWeaponPose();p.view.playMeleeReaction(clip);
        p.pistolWhip={time:0,struck:false,duration:p.view.reactionDuration(clip)??.65,crouched:state.crouched};
       }
      }
      if(!p.pistolWhip){
       engaged=true;poseForGun(p,p.weapon);this.aimGun(p,offset,aim);
       if(!state.crouched){
        gunMoveControl=gunMoveFor(p,p.weapon);
        if(!stationaryCop&&!p.flags?.stayInSamePlace&&!p.frozen&&distance*distance<6&&(!p.gunState?.active||hasWeaponFlag(p.weapon.info,WEAPON_FLAG.moveFire)))gunBackup=true;
       }
      }
     }
    }else if(p.pursuitCarSeek&&p.down===0){
     const seek=p.pursuitCarSeek,step=this.stepCopEntitySeek(p,dt,seek,seek.car.body.translation(),seek.car.boundRadius+1,()=>this.clearPursuitCarSeek(p));
     ({dx,dz}=step);policeSpeed=step.speed;
    }else if(crimTarget&&p.health>0&&p.down===0){
     // CTaskComplexKillCriminal (TaskComplexKillCriminal.cpp:81): idle cop draws pistol and engages NPC shooter/attacker.
     p.arrest=0;p.fight=undefined;p.copWeapon='pistol';
     const fight=p.gunFight??={shooting:false,lastAttack:-Infinity},range=p.weapon?.info.targetRange??25;
     if(!visible)fight.shooting=false;
     else if(!fight.shooting)fight.shooting=distance<=range/4||distance<=range/2&&this.clock-fight.lastAttack>=2;
     else if(distance>=range||distance>=range/2&&this.clock-fight.lastAttack>=2)fight.shooting=false;
     ({dx,dz}=this.seekStep(p,target,dt));
     policeSpeed=fight.shooting?0:p.runSpeed;
     if(fight.shooting&&p.weapon&&distance<p.weapon.info.weaponRange){
      engaged=true;poseForGun(p,p.weapon);this.aimGun(p,offset,aim);
      if(!state.crouched)gunMoveControl=gunMoveFor(p,p.weapon);
     }
    }else{
     p.arrest=0;p.fight=undefined;
     if(p.crouchWhenShooting)state.crouched=false;
     // CEventPedToChase's CTaskComplexSeekEntity: run at the criminal, walk inside 2 m, stop within 1 m.
     if(p.chase&&p.down===0){const step=this.stepCopSeek(p,dt);({dx,dz}=step);policeSpeed=step.speed;}
     // GenerateRoadBlockPedsForCar gives a roadblock cop CTaskComplexWanderCop at PEDMOVE_STILL and bStayInSamePlace:
     // outside the pursuit he stands at his post rather than walking off.
     else if(stationaryCop&&!fleeing&&policeSpeed===undefined)policeSpeed=0;
    }
    if(engaged)gunHeading=offset;
    if(gunHeading&&!p.view.gettingHit&&(gunHeading.x||gunHeading.z))state.heading=turnToward(state.heading,Math.atan2(gunHeading.x,gunHeading.z),dt,p.headingChange);
    if(p.weapon&&p.gunState)this.stepPedGun(p,p.weapon,eye,aim,cars,dt,engaged);
    if(p.gun)p.gun.root.visible=p.copWeapon==='pistol'&&!p.weaponHidden;
    if(p.stick)p.stick.root.visible=p.copWeapon==='nightstick';
   }else if(!p.officer&&this.holdsGun(p)&&spot){
    p.flash=Math.max(0,p.flash-dt);
    if(gunHeading&&!p.view.gettingHit&&(gunHeading.x||gunHeading.z))state.heading=turnToward(state.heading,Math.atan2(gunHeading.x,gunHeading.z),dt,p.headingChange);
    this.stepPedGun(p,p.weapon!,spot.eye,spot.aim,cars,dt,gunEngaged,fleeDriveUp?.approach.command??fleeShooting,!fleeDriveUp&&fleeShooting?.phase==='burst');
   }else{
    p.flash=Math.max(0,p.flash-dt);
   }
   // Always keep muzzle flash material visibility synced with p.flash, even when walking or idle.
   if(p.gun)for(const binding of p.gun.materialBindings)if(binding.source.texture.toLowerCase().startsWith('muzzle'))binding.material.visible=p.flash>0;
    // CTaskComplexWalkRoundBuildingAttempt, while it runs, steers the ped round the wall it walked into.
    let walkRoundSpeed:number|undefined;
    if(p.walkRound){const steer=this.stepWalkRound(p,dt);if(steer){dx=steer.dx;dz=steer.dz;walkRoundSpeed=steer.speed;}}
    const routeStop=p.routeStop;
    let stopX=attractorSlide?.x??0,stopZ=attractorSlide?.z??0;
    if(routeStop){
     const kind=p.order?.kind;
     if(dx||dz||kind!=='standStill'&&kind!=='achieveHeading'||p.health<=0||p.down>0||p.frozen)p.routeStop=undefined;
     else{
      const elapsed=Math.min(dt,routeStop.remaining),next=routeStop.remaining-elapsed;
      // Integrate the fading association's weight over this physics step, including a partial final step.
      const shift=NODE_ROUTE_STOP_BLEND*(routeStop.remaining+next)*.5*elapsed;
      stopX=routeStop.x*shift;stopZ=routeStop.z*shift;
      routeStop.remaining=next;if(next<=0)p.routeStop=undefined;
      orderSpeed=0;
     }
    }
    const length0=Math.hypot(dx,dz);
    if(!p.walkRound&&!p.walkRoundObject&&p.blocked>.3&&p.down===0&&length0>.01){const slide=sidestepDirection(dx/length0,dz/length0,p.id%2?1:-1);dx=slide.x*length0;dz=slide.z*length0;}
     const retaliating=!carMeleeOrder&&!p.officer&&p.retaliate>0&&p.health>0&&p.down===0&&(!p.follow||(p.foe?.health??0)>0)&&p.taunt===undefined;
     const retaliateDist=retaliating?Math.hypot((p.foe&&p.foe.health>0?p.foe.actor.player.position:this.sim.player.position).x-state.position.x,(p.foe&&p.foe.health>0?p.foe.actor.player.position:this.sim.player.position).z-state.position.z):Infinity;
     const wanderSpeed=p.target||interiorGoal?(p.evacuating?p.sprintSpeed:p.walkSpeed):0;
     const length=Math.hypot(dx,dz),target=p.down>0||p.stagger>0||p.scratch>0||p.taunt!==undefined||p.drowning||p.landing!==undefined||p.air||p.rage||p.chat||p.loiter&&p.flee<=0&&p.retaliate<=0?0:walkRoundSpeed??reactionHold??(fleeing||retaliating?undefined:orderSpeed)??policeSpeed??gunHold??followSpeed??reactSpeed??investigateSpeed??stealSpeed??hangoutSpeed??fleeEntry?.speed??fleeDriveUp?.speed??(retaliating?(retaliateDist>MELEE_SEEK_REACH&&!p.fight&&!p.flags?.stayInSamePlace?p.runSpeed:0):(p.flee>0?p.sprintSpeed:wanderSpeed));
    // Eased gait: peds burst from their current pace instead of teleporting
    // to full sprint, so hit-frame strikes still connect mid-exchange.
    if((reactionHold===0||crossingSpeed===0||busStanding)&&target===0)p.gait=0;
    else p.gait+=(target-p.gait)*(1-Math.exp(-8*dt));
    const speed=p.gait;
    // The plain wander's CTaskSimpleGoToPoint at a walk or faster, the only go-to ProcessStaticCounter counts here.
    // A recruit's seek (CTaskComplexGangFollower) counts too, but only while it is up against something: the counter
    // grows only within 4 frames of a collision (m_StaticCounter, iOS 0x10035bcf8).
    const followWalk=p.follow&&followSpeed!==undefined&&target>=p.walkSpeed*.5&&p.retaliate<=0&&p.blocked>0;
    const wanderWalk=target>=p.walkSpeed*.5&&!p.officer&&!p.follow&&!p.gunReact&&!p.evade&&!p.carReact&&!p.fight&&p.flee<=0&&p.retaliate<=0&&p.down===0&&p.stagger<=0;
   // CPed::UpdateHeading: the ped turns toward where it is going at its pedstats heading change rate (degrees per
   // frame) and its clips carry it along its facing.
   const gettingHit=p.view.gettingHit;
   if(gettingHit){
    // CTaskSimpleBeHit::ProcessPed (0x620A20) tracks the frontal attacker's live position while the reaction runs.
    const hitAttacker=p.view.hitAttacker;
    const at=hitAttacker===undefined?undefined:this.people.find(source=>source.collider.handle===hitAttacker)?.actor.player.position;
    state.heading=previousHeading;
    if(at){
     const x=at.x-state.position.x,z=at.z-state.position.z;
     if(x||z)state.heading=turnToward(previousHeading,Math.atan2(x,z),dt,p.headingChange);
    }
   }else if(!gunHeading&&length>.01&&p.down===0&&(speed>.05||p.officer&&!!this.law?.level)){
    let delta=Math.atan2(dx,dz)-state.heading;while(delta>Math.PI)delta-=2*Math.PI;while(delta<-Math.PI)delta+=2*Math.PI;
    const turn=p.headingChange*Math.PI/180*50*dt;state.heading+=Math.max(-turn,Math.min(turn,delta));
   }
   state.speed=speed;
   const controls={x:0,y:gunMoveControl?(gunBackup?-1:0):speed>.05?-1:0,cameraYaw:state.heading,walk:target<=p.walkSpeed,sprint:target>=(p.runSpeed+p.sprintSpeed)/2,jump:false,gunMove:gunMoveControl};
   const hitShift=gettingHit&&p.down===0&&!p.air&&!p.drowning?p.view.hitForwardShift(dt):undefined;
   const strikeStep=!gettingHit&&p.down===0&&!p.air&&!p.drowning?p.view.meleeForwardStep(dt):undefined;
   const steppedControls=p.view.step(dt,controls,p.actor);
   // CTaskSimpleGunControl close-range backup extracts root motion from GUNMOVE_BWD in actor space.
   if(gunMoveControl&&gunBackup&&!gettingHit&&p.down===0&&!p.air&&!p.drowning&&steppedControls.animationMotion){
    const m=steppedControls.animationMotion,sin=Math.sin(state.heading),cos=Math.cos(state.heading);
    if(steppedControls.animationMotionSpace==='actor')p.animShift={x:m.x*cos+m.z*sin,z:-m.x*sin+m.z*cos};
    else p.animShift={x:m.x,z:m.z};
   }
   const footstep=p.health>0&&p.down===0?p.view.footstep():undefined;if(footstep)this.onFootstep?.(p,{...state.position,y:state.position.y+1},footstep.move,footstep.foot);
   const center=p.down>0?.3:.9,position=p.body.translation();
   const along=length&&p.down===0?{x:Math.sin(state.heading),z:Math.cos(state.heading)}:{x:length?dx/length:0,z:length?dz/length:0};
   // A drowning or drowned ped floats where the buoyancy force balances gravity: the origin 0.727 under the surface
   // alive and 0.056 under it dead (1.8× buoyancy), at most 0.1 units a frame either way, instead of falling.
   // A swimmer is held where ProcessSwimmingResistance puts him: the origin 0.55 under treading, 0.4 at the
   // breaststroke and 0.2 at the crawl.
   const swim=p.order?.kind==='swim'&&p.health>0?p.order:undefined;
   if(!swim&&p.actor.player.swimming){p.actor.player.swimming=false;p.actor.player.swimState=0;}
   const water=(p.drowning||p.drowned||swim)&&this.waterLevel?this.waterLevel(position.x,-position.z,position.y+PED_ORIGIN_HEIGHT):undefined;
   const floatDepth=swim?swimSubmergeZ(swim.state===SWIM.sprint?1:0,swim.state===SWIM.sprinting?1:0):pedFloatDepth(!p.drowned);
   // CTaskSimpleInAir: an airborne ped falls with CPhysical::ApplyGravity and the ped air resistance; on the
   // ground the controller's own probe keeps him on slopes and stairs.
   if(p.air){p.air.vz-=NATIVE_JUMP_GRAVITY*dt;p.air.vz*=Math.pow(Math.max(0,1-Math.abs(p.air.vz)/50*NATIVE_PED_AIR_RESISTANCE),dt*50);p.air.minVz=Math.min(p.air.minVz,p.air.vz);p.air.seconds+=dt;}
   // CTaskSimpleInAir in a jump's glide: TestForClimb each frame while it falls no faster than 0.2 a frame and still moves
   // over 0.05 a frame across the ground, unless an edge without room to stand was met; a hold found is climbed.
   const climbWorld=this.sim.climbWorld,climbDurations=this.sim.climbDurations;
   if(p.air?.h&&!p.air.invalidClimb&&p.health>0&&p.air.vz>-.2*50&&Math.hypot(p.air.h.x,p.air.h.z)>.05*50&&climbWorld&&climbDurations){
    const native=this.pedClimbState(p),found=testForClimb(climbWorld,native,false);
    if(found==='invalid')p.air.invalidClimb=true;
    else if(found){p.climb=new NativeClimbTask(found.entity,found.hold,initialClimbHeight(found.hold.position,native.position,true),!!p.air.forceClimb,climbDurations);p.air=undefined;this.stepPedClimb(p,dt);continue;}
   }
   // `position` is the collider centre, 0.9 above the feet standing and 0.3 down; the target is the feet under the origin.
   // physicalFlags.bDontApplySpeed (FREEZE_CHAR_POSITION): CPhysical::ApplyMoveSpeed moves a frozen ped not at all, so
   // it does not fall either.
   const vertical=p.frozen&&water===undefined?0:water!==undefined?Math.max(-5*dt,Math.min(5*dt,water-floatDepth-PED_ORIGIN_HEIGHT+(p.down>0?.3:.9)-position.y)):p.air?p.air.vz*dt:-5*dt+(state.position.y+center-position.y);
   const held=(p.drowning&&p.health>0)||!!p.air||p.landing!==undefined;
   // A fallen ped's low collider ignores the cars: the controller would otherwise shove it out of a car parked
   // over it, through the road (the get-up waits for the car instead, CTaskSimpleGetUp).
   const forward=hitShift??strikeStep?.forward;
   const shift=forward===undefined?(gettingHit?undefined:p.animShift):pedReactionMotion({x:0,y:forward},state.heading);
   const stride=strikeStep?speed*dt*strikeStep.strideWeight:speed*dt;
   p.animShift=undefined;
   // A frozen ped's move speed is reset rather than applied, whatever fed it: the shoves it takes, its clips' root
   // motion and the controller's own push out of whatever it overlaps leave it where it stands (CRASH1's girl, frozen at
   // her window, wandered off under her panic clips). It is not moved at all.
   const pushesDoorBlockers=walkingStraightToDoor&&walkRoundSpeed===undefined&&!held&&!p.frozen&&speed>0;
   const order=p.order;
   const pointOrder=order?.kind==='goToPoint'||order?.kind==='followNodeRoute'||order?.kind==='followRoute'?order:undefined;
   const requestedPace=orderSpeed??0;
   const canWalkRoundObject=pointOrder&&!p.walkRoundObject&&!p.walkRound&&!held&&!p.frozen&&p.health>0&&p.down===0&&speed>.05&&
    requestedPace>0&&!!this.scriptObjectWalkRoundFootprint;
   // The rider and pillion can be thrown into the same space. Their character sweeps must still reach the ground.
   const bikeEjection=!!p.air?.fromBike;
   const leanApproach=p.gangLean?.phase==='approach'?p.gangLean:undefined;
   const leanBody=p.gangLean&&!leanApproach&&p.gangLean.phase!=='face'?p.gangLean.car.car.body.handle:undefined;
   const filter=p.ignoredColliders||crashBike||bikeEjection||leanBody!==undefined?(c:RAPIER.Collider)=>!p.ignoredColliders?.has(c.handle)
    &&(leanBody===undefined||c.parent()?.handle!==leanBody)
    &&!crashBike?.colliders.has(c.handle)&&(!bikeEjection||c.handle!==this.sim.playerCollider.handle&&c.solverGroups()!==PED_SOLVER_GROUPS)
    &&(p.down<=0||notCarCollider(c))
    :p.down>0?notCarCollider:undefined;
   const trackPursuitCollision=this.activePursuitArrest(p)&&!p.crew?.roadblock;
   const desired={
    x:(held||gettingHit?0:along.x*stride+stopX)+p.impulse.x*dt+(p.air?.h?.x??0)*dt+(shift?.x??0),
    y:vertical,
    z:(held||gettingHit?0:along.z*stride+stopZ)+p.impulse.z*dt+(p.air?.h?.z??0)*dt+(shift?.z??0),
   };
   const sweep=p.frozen&&water===undefined?{movement:{x:0,y:0,z:0},grounded:true,hits:undefined}:characterMovement(p.controller,p.collider,desired,
    filter,!!(p.areaCode??this.visibleArea?.())||pushesDoorBlockers||attractorCollisionGoal!==undefined||canWalkRoundObject===true||!!leanApproach||trackPursuitCollision);
   const {movement,hits}=sweep;
   if(trackPursuitCollision&&hits?.size&&Math.hypot(desired.x-movement.x,desired.z-movement.z)>.001)p.pursuitHitObstacle=true;
   if(leanApproach&&this.frameDue){
    // The native go-to counter counts contact frames without a quarter unit of travel.
    if(!hits?.size)leanApproach.blocked=undefined;
    else{
     const blocked=leanApproach.blocked,at=state.position;
     if(!blocked||(at.x-blocked.origin.x)**2+(at.y-blocked.origin.y)**2+(at.z-blocked.origin.z)**2>=1/16)
      leanApproach.blocked={origin:{...at},frames:0};
     else if(++blocked.frames>30)this.stopGangLean(p);
    }
   }
   let {grounded}=sweep;
   if(bikeEjection&&vertical<0&&Math.abs(movement.y)<.0001){
    // A side contact at zero sweep time can consume the controller's descent. Check the room below the fallen sphere
    // directly so it can slide past the rider's capsule and still stop at the floor or a solid obstacle.
    const origin=p.collider.translation(),hit=this.sim.world.castShape({x:origin.x+movement.x,y:origin.y,z:origin.z+movement.z},
     p.collider.rotation(),{x:0,y:-1,z:0},p.collider.shape,p.controller.offset(),-vertical,false,
     RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,this.sim.playerCollider,p.body,filter);
    movement.y=-(hit?.time_of_impact??-vertical);
    grounded=!!hit&&hit.normal1.y>=Math.cos(p.controller.maxSlopeClimbAngle());
   }
   if(swim)swim.grounded=grounded;
   p.groundContactDue=grounded&&water===undefined;
   if(p.down>0&&p.air&&grounded&&p.air.vz<=0)p.air=undefined;
   if(water===undefined&&p.health>0&&p.down===0){
    // As for the player, a non-interruptible script animation owns the pose
    // during flight. Gravity, contact and damage still run.
    const scriptPose=p.order?.kind==='playAnim'&&p.order.uninterruptable;
    if(!p.air&&!grounded&&movement.y<-4.5*dt){
     // Off the ground with the 5 m/s pull fully spent: the ped is in the air (bIsInTheAir) from this frame's gravity.
     const vz=-NATIVE_JUMP_GRAVITY*dt;p.air={vz,minVz:vz,seconds:0};
    }else if(p.air&&grounded&&p.air.vz<=0){
     // CTaskComplexInAirAndLand: FALL_fall lands as a collapse (or a knockdown past 0.4 units a frame), a glide as
     // FALL_land; the height costs the same damage as the player's landing.
     const minVz=p.air.minVz,fell=p.air.clip==='fall_fall';p.air=undefined;
     const damage=landingDamage(minVz,{fallFall:fell});
     if(!scriptPose&&p.view.reactionName&&/^fall_/.test(p.view.reactionName))p.view.clearReaction();
     if(fell&&minVz<-0.4*50){this.hit(p,Math.sin(state.heading),Math.cos(state.heading),0,'ko_skid_back',1000);}
     else if(!scriptPose){const clip=fell?'fall_collapse':'fall_land';const duration=p.view.reactionDuration(clip)??(fell?1.5:0.6);if(p.view.hasReaction(clip))p.view.playReaction(clip,duration);p.landing=duration;}
     if(damage>0){this.damageCollider(p.collider.handle,damage,{x:Math.sin(state.heading),z:Math.cos(state.heading)},'bullet',{weapon:WEAPON.fall,noSource:true});
      // CTaskComplexDie::SayDeathSample for WEAPON_FALL (with blood on): AE_PED_CRUNCH on the ped.
      if(p.health<=0)this.onCrunch?.(p,{...state.position});}
    }else if(p.air){
     // FALL_glide until the fall passes 0.1 units a frame with nothing under it: CTaskSimpleInAir's vertical line from
     // the ped's centre down 4 units (buildings, vehicles and objects, no peds) hitting finds the ground near enough
     // that the drop stays a glide. FALL_fall, once started, stays.
     const ground=()=>!!this.sim.world.castRay(new RAPIER.Ray({x:state.position.x,y:state.position.y+1,z:state.position.z},{x:0,y:-1,z:0}),4,true,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,p.collider,p.body,c=>c.solverGroups()!==PED_SOLVER_GROUPS);
     const clip=p.air.clip==='fall_fall'||p.air.vz<-0.1*50&&!ground()?'fall_fall':'fall_glide';
     if(!scriptPose&&p.air.clip!==clip&&p.view.hasReaction(clip)){p.air.clip=clip;p.view.playReaction(clip,1e6);}
    }
   }
   if(p.landing!==undefined){p.landing-=dt;if(p.landing<=0)p.landing=undefined;}
   if(attractorCollisionGoal&&hits?.size&&this.attractorApproachBlocked(attractorCollisionGoal,hits)){
    if(p.order?.kind==='goToPoint'&&p.order.mapAttractor)this.onMapAttractorApproachBlocked?.(p);
    else this.leaveAttractor(p);
   }
   if(canWalkRoundObject&&hits?.size&&movement.x*along.x+movement.z*along.z<speed*dt*.5){
    for(const collider of hits){
     if(this.startWalkRoundObject(p,pointOrder,collider,requestedPace))break;
    }
   }
   let pushedPed=false;
   // GoToCarDoorAndStandStill sets bPushOtherPeds on the direct approach. Physical weights the walker four to one.
   // The kinematic bodies receive that share of the speed lost at an actual pedestrian contact.
   if(pushesDoorBlockers&&hits?.size){
    const progress=(movement.x*along.x+movement.z*along.z)/dt;
    const transfer=.8*Math.min(speed,Math.max(0,speed-progress));
    if(transfer>0)for(const other of this.people){
     if(other===p||!hits.has(other.collider.handle)||other.frozen||other.collisionWait||other.health<=0||other.down>0)continue;
     const q=other.actor.player.position;
     if((q.x-state.position.x)*along.x+(q.z-state.position.z)*along.z<=0)continue;
     const carried=other.impulse.x*along.x+other.impulse.z*along.z;
     const push=transfer-carried;
     if(push<=0)continue;
     other.impulse.x+=along.x*push;other.impulse.z+=along.z*push;
     pushedPed=true;
    }
   }
   if(!pushedPed&&speed&&Math.hypot(movement.x,movement.z)<speed*dt*.2)p.blocked+=dt;else p.blocked=0;
   // CPedIntelligence::ProcessStaticCounter: m_AnotherStaticCounter counts while a walker stays within a quarter unit.
   if(wanderWalk||followWalk){const s=p.stuck;if(!s||(position.x-s.x)**2+(position.z-s.z)**2>=1/16)p.stuck={x:position.x,z:position.z,seconds:0};else s.seconds+=dt;}else p.stuck=undefined;
   // CEventBuildingCollision: a step mostly stopped by something fixed ahead, on a ped seeking someone or going to a
   // point, gets ComputeBuildingCollisionResponse's answer.
   if(!p.walkRound&&!p.walkRoundObject&&!held&&speed>.05&&p.down===0&&p.health>0&&!p.air&&Math.hypot(movement.x,movement.z)<speed*dt*.5)this.buildingCollision(p,along);
   p.body.setNextKinematicTranslation({x:position.x+movement.x,y:position.y+movement.y,z:position.z+movement.z});
   p.impulse.x*=Math.exp(-5*dt);p.impulse.z*=Math.exp(-5*dt);
  }
 }
 afterStep(night=0){
  // Sample once per native frame, at the position committed by the movement controller.
  const sample=this.frameDue?this.sampleGroundBrightness:undefined;
  for(const p of this.people){
   if(p.outsideArea)continue;
   const center=p.body.translation(),foot={x:center.x,y:center.y-(p.down>0?.3:.9),z:center.z};
   p.actor.player.position=foot;
   if(sample&&p.groundContactDue&&p.view.root.visible&&p.collider.isEnabled()){
    p.contactBrightness=sample(foot,p.collider,night)??p.contactBrightness;
   }
  }
 }
 /** CCollision::CheckCameraCollisionPeds (0x415320): a drawn ped whose bound centre is within 1 unit (2D) of the camera
  * and whose hit spheres reach the near clip (GetNearestDistanceOfPedSphereToCameraNearClip <= 0) is made invisible for
  * this frame, and restoreCameraHidden puts it back. The ped hit colmodel's 12 spheres are AUTHORED here as five of
  * radius 0.25 up the ped's axis. Browser space. */
 hideNearCamera(camera:{x:number;y:number;z:number},front:{x:number;y:number;z:number},near:number){
  const offset=camera.x*front.x+camera.y*front.y+camera.z*front.z;
  for(const p of this.people){
   if(!p.view.root.visible)continue;
   const q=p.actor.player.position;
   if((q.x-camera.x)**2+(q.z-camera.z)**2>=1)continue;
   let nearest=Infinity;
   for(const h of HIT_SPHERE_HEIGHTS)nearest=Math.min(nearest,q.x*front.x+(q.y+h)*front.y+q.z*front.z-offset-.25-near);
   if(nearest>0)continue;
   p.view.root.visible=false;this.cameraHidden.push(p);
  }
 }
 restoreCameraHidden(){for(const p of this.cameraHidden)if(this.people.includes(p))p.view.root.visible=true;this.cameraHidden.length=0;}
 private cameraHidden:Pedestrian[]=[];
 /** The player's group members (PassengerCrowd), without building a whole snapshot. */
 /** The player's followers the car entry seats by taking them off the street and making them again inside: street
  * recruits only, and not those told to stay in position. A script's ped keeps its handle, so it is not one of them. */
 /** CPedGroupMembership's member slot: the first one free (0 to 6), kept until the follower leaves. */
 private memberSlot(p:Pedestrian){
  if(p.followSlot===undefined||this.people.some(o=>o!==p&&o.follow&&o.health>0&&o.followSlot===p.followSlot)){
   const taken=new Set(this.people.filter(o=>o!==p&&o.follow&&o.health>0).map(o=>o.followSlot));
   let slot=0;while(slot<6&&taken.has(slot))slot++;p.followSlot=slot;p.followState=undefined;
  }
  return p.followSlot;
 }
 /** CTaskComplexFollowLeaderInFormation(group, leader, Offsets[slot], 10), FOLLOW_LIMITED's task (iOS 0x100433f2c,
  * 0x1004343e8, 0x1004344b4): the seek to the player plus Offsets[slot] in world axes (never turned, never latched),
  * routed through pedestrian nodes on foot and done within 1 unit (the car's bounding radius while he drives),
  * walking under 2 units, running under 10 and
  * sprinting beyond, and standing 500 ms beside a still player. While he drives more than 10 units off it stops and
  * pauses until he is on foot within 10. */
 private formationFollower(p:Pedestrian,leaderAt:{x:number;y:number;z:number},ride:WorldCar|undefined,leaderStill:boolean,dt:number){
  const here=p.actor.player.position,slot=this.memberSlot(p),gap=Math.hypot(leaderAt.x-here.x,leaderAt.y-here.y,leaderAt.z-here.z);
  if(p.followPaused){if(ride||gap>=FORMATION_FOLLOW_DISTANCE)return {dx:0,dz:0,speed:0};p.followPaused=undefined;}
  if(p.followStand!==undefined){p.followStand-=dt;if(p.followStand>0)return {dx:0,dz:0,speed:0};p.followStand=undefined;}
  if(p.holdPosition){p.followStand=FOLLOWER_STAND_SECONDS;return {dx:0,dz:0,speed:0};}
  if(ride&&gap>FORMATION_FOLLOW_DISTANCE){p.followPaused=true;return {dx:0,dz:0,speed:0};}
  const [ox,oy]=GROUP_TELEPORT_OFFSETS[slot],target={x:leaderAt.x+ox,y:leaderAt.y+PED_ORIGIN_HEIGHT,z:leaderAt.z-oy};
  const dx=target.x-here.x,dz=target.z-here.z,d=Math.hypot(dx,dz);
  if(d<=(ride?ride.boundRadius:1)){if(leaderStill)p.followStand=FOLLOWER_STAND_SECONDS;return {dx,dz,speed:0};}
  return {...(ride?{dx,dz}:this.seekStep(p,target,dt,{keepWaypointDistance:true,keepUnchangedRoute:true})),
   speed:d<2?p.walkSpeed:d<10?p.runSpeed:p.sprintSpeed};
 }
 /** CTaskComplexGangFollower for a recruit following the player on foot (iOS 0x1003faa78, 0x1003faf30, 0x1003fb200):
  * the seek to the player plus the member slot's formation offset (gangFollowerOffset), walking, running or
  * sprinting by the distance to it and done within 0.5; beside a player who is not walking, a 500 ms stand-still and
  * a 50 ms pause before seeking again; told to wait, the same stand-still where it is. m_AnotherStaticCounter over
  * 30 frames stands it still instead; from 9 frames within 8 units of the player it aims past him (the offset set to
  * the player less itself). The seek uses pedestrian nodes with a live endpoint at the formation slot, with no
  * FOLLOW_ARRIVE line (speech banks are not shipped). A stand ends in CTaskSimplePause(50), or one time in 30 in a turn
  * to face a member picked at random (the leader when it picks itself; nobody, and the pause, for an empty slot). */
 private gangFollower(p:Pedestrian,leaderAt:{x:number;y:number;z:number},leaderMoving:boolean,dt:number):{dx:number;dz:number;speed:number;face?:{x:number;z:number}}{
  const here=p.actor.player.position;
  const slot=this.memberSlot(p);
  const st=p.followState??={offset:{x:0,y:0},latched:false};
  if(p.followStand!==undefined){
   p.followStand-=dt;if(p.followStand>0)return {dx:0,dz:0,speed:0};p.followStand=undefined;
   if(p.followRoll){
    p.followRoll=undefined;
    const face=this.followerTurnTarget(p);
    if(face)p.followFace=face;else{p.followStand=FOLLOWER_PAUSE_SECONDS;return {dx:0,dz:0,speed:0};}
   }
  }
  if(p.followFace){
   const f=p.followFace,at=f==='leader'?leaderAt:f.health>0&&f.follow&&this.people.includes(f)?f.actor.player.position:undefined;
   if(at)return {dx:0,dz:0,speed:0,face:{x:at.x,z:at.z}};
   p.followFace=undefined;
  }
  if(p.holdPosition){this.standFollower(p);return {dx:0,dz:0,speed:0};}
  const h=this.sim.player.heading,forward={x:Math.sin(h),y:-Math.cos(h)};
  const offset=gangFollowerOffset(slot,{position:{x:leaderAt.x,y:-leaderAt.z,z:leaderAt.y},right:{x:forward.y,y:-forward.x},forward,moving:leaderMoving},st);
  const stuck=p.stuck?.seconds??0;
  if(stuck>FOLLOWER_STUCK_SECONDS){p.stuck=undefined;this.standFollower(p);return {dx:0,dz:0,speed:0};}
  if(stuck>=FOLLOWER_UNSTICK_SECONDS&&Math.hypot(leaderAt.x-here.x,leaderAt.z-here.z)<FOLLOWER_UNSTICK_RANGE){
   st.offset={x:leaderAt.x-here.x,y:-(leaderAt.z-here.z)};p.stuck=undefined;this.standFollower(p);return {dx:0,dz:0,speed:0};
  }
  const target={x:leaderAt.x+offset.x,y:leaderAt.y+PED_ORIGIN_HEIGHT,z:leaderAt.z-offset.y};
  const dx=target.x-here.x,dz=target.z-here.z,gait=gangFollowerGait(Math.hypot(dx,dz));
  if(gait==='arrived'){if(!leaderMoving)this.standFollower(p);return {dx,dz,speed:0};}
  // Keep the gang task's moving formation and pace. A straight line to that
  // slot can cross a fence, just as it can for the limited follow task.
  const leg=this.seekStep(p,target,dt,{keepWaypointDistance:true,keepUnchangedRoute:true,liveFinalPoint:true});
  return {...leg,speed:gait==='walk'?p.walkSpeed:gait==='run'?p.runSpeed:p.sprintSpeed};
 }
 /** GangFollower's CTaskSimpleStandStill(500, false, false, 8). */
 private standFollower(p:Pedestrian){p.followStand=FOLLOWER_STAND_SECONDS;p.followRoll=true;}
 /** CTaskComplexGangFollower::CreateNextSubTask after a stand (iOS 0x1003faa78): when (int)(R16 × 30) is 20, the member
  * in slot (int)(CountMembers × R16), or the leader if that is the ped itself; nothing otherwise, or for an empty slot. */
 private followerTurnTarget(p:Pedestrian):Pedestrian|'leader'|undefined{
  if(Math.floor(this.followRandom()*30)!==20)return undefined;
  const members=this.people.filter(o=>o.follow&&o.health>0);
  const slot=Math.floor(members.length*this.followRandom());
  const other=members.find(o=>o.followSlot===slot);
  return other===p?'leader':other;
 }
 /** The living followers a script did not make: the player's street recruits on foot. */
 streetFollowers(){let n=0;for(const p of this.people)if(p.follow&&!p.mission&&p.health>0)n++;return n;}
 streetGroupMembers(){return this.people.filter(p=>p.follow&&!p.mission&&p.health>0);}
 followers(){const out:{id:number;position:{x:number;y:number;z:number};health:number;down:number;slot?:number}[]=[];for(const p of this.people)if(p.follow&&!p.mission&&!p.holdPosition)out.push({id:p.id,position:p.actor.player.position,health:p.health,down:p.down,slot:p.followSlot});return out;}
 /** A follower sent running to its seat's door in the player's car, or (no point) back to following. */
 sendToSeat(id:number,point?:{x:number;z:number}){const p=this.people.find(q=>q.id===id);if(p)p.seatTarget=point&&{...point};}
 /** The drawn peds, for CPed::PreRenderAfterTest's dummy shadows: their ids and BONE_ROOT in the world (browser space). */
 *shadowCasters(){for(const p of this.people)if(p.view.root.visible)yield {id:p.id,root:p.view.shadowPosition()};}
 render(alpha:number,thermal=false){
  const area=this.visibleArea?.();
  for(const p of this.people){
   // NativeCharacter.update and vehicle poses both set root.visible. Apply
   // the script and area gates before either renderer can show the actor.
   if(p.hidden||!this.inVisibleArea(p,area)){p.view.root.visible=false;continue;}
   p.view.setThermal(thermal);p.view.setScorched(!!p.renderScorched);
   const escape=p.escapeBoarding;
   if(escape?.phase&&this.renderDoorEntry(p,escape.car,escape.phase,escape.clips?.[escape.phase],escape.time,alpha,this.fleeDriverEntryAnchor))continue;
   const bus=p.attract?.bus,entry=bus?.boarding;
   if(entry?.finishing)continue;
   if(bus&&entry?.phase&&entry.phase!=='stand'&&entry.phase!=='falling'&&
    this.renderDoorEntry(p,bus.car,entry.phase,entry.clips?.[entry.phase],entry.time,alpha,this.busEntryAnchor))continue;
   if(p.view.inVehiclePose)p.view.endVehicle();
   p.view.update(p.actor,alpha);
   if(this.facialTalkClip)p.view.applyChatFacialTalk(this.facialTalkClip);
  }
 }
 private renderDoorEntry(p:Pedestrian,car:WorldCar,phase:BusEntryPhase|'pullout',clip:BusEntryClip|undefined,time:number,alpha:number,anchor:WorldPedestrians['busEntryAnchor']){
  if(car.disposed||!clip||p.order||p.health<=0||p.down>0)return false;
  const seconds=Math.max(0,time-(1-alpha)*this.stepDt);
  const multiplier=phase==='getIn'?Math.max(0,1-seconds/clip.clip.duration):phase==='closeInside'?0:1;
  const local=anchor?.(car,multiplier);if(!local)return false;
  p.view.updateVehicle({vehicle:car.car.root,local,renderWithVehicle:false},{clip:clip.key,seconds,blend:phase==='closeInside'?1:Math.min(1,seconds*4)});
  return true;
 }
 setLighting(worldAmbient:readonly number[]|undefined,objectAmbient:readonly number[]|undefined,sunMultiplier:number,night:number,lights:NativePointLights){
  for(const p of this.people){
   if(!p.view.root.visible)continue;
   const factor=worldAmbient?nativeContactLightMultiplier(worldAmbient,p.contactBrightness??DEFAULT_CONTACT_SURFACE_BRIGHTNESS):1;
   p.view.setAmbient(objectAmbient,sunMultiplier*factor,factor,lights.area);
   p.view.setNight(night);
   p.view.setLocalLights(lights);
  }
 }
 private canDeleteWorldPed(p:Pedestrian){
  return !p.mission&&!p.attackWave&&!p.escapeBoarding&&!playerGroupMember(this,p);
 }
 /** CWorld::ClearPedsFromArea (CLEAR_AREA_OF_CHARS): the deletable peds inside the box (renderer corners) go. */
 clearPedsInBox(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number}){
  const lo={x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),z:Math.min(a.z,b.z)},hi={x:Math.max(a.x,b.x),y:Math.max(a.y,b.y),z:Math.max(a.z,b.z)};
  let removed=0;
  this.people=this.people.filter(p=>{
   if(!this.canDeleteWorldPed(p))return true;
   const q=p.actor.player.position,y=q.y+PED_ORIGIN_HEIGHT;
   if(q.x<lo.x||q.x>hi.x||y<lo.y||y>hi.y||q.z<lo.z||q.z>hi.z)return true;
   this.remove(p);removed++;return false;
  });
  return removed;
 }
 /** CWorld::ClearExcitingStuffFromArea's ped pass uses a strict horizontal radius. */
 clearPedsInArea(point:{x:number;z:number},radius:number){
  let removed=0;
  this.people=this.people.filter(p=>{
   if(!this.canDeleteWorldPed(p))return true;
   const q=p.actor.player.position;
   if(Math.hypot(q.x-point.x,q.z-point.z)>=radius)return true;
   this.remove(p);removed++;return false;
  });
  return removed;
 }
 /** CEntryExit::WarpGangWithPlayer (0x43F1F0), when the entrance accepts the player's group (ENEX_FLAG_ACCEPT_NPC_GROUP):
  * each living follower is teleported to the formation offsets around the player's new point (while there are offsets
  * left and the point is valid), its reactions flushed (FlushImmediately), turned to face him and given his area. A
  * script's order on a mission recruit is left to the script. Returns how many came along. */
 warpGangWithPlayer(at:{x:number;y:number;z:number},area:number|undefined,valid:(point:{x:number;y:number;z:number})=>boolean,onWarp?:(ped:Pedestrian)=>void){
  let slot=0,warped=0;
  for(const p of this.people){
   if(!p.follow||p.health<=0)continue;
   let point:{x:number;y:number;z:number}|undefined;
   while(slot<GROUP_TELEPORT_OFFSETS.length&&!point){const [ox,oy]=GROUP_TELEPORT_OFFSETS[slot++];const tried={x:at.x+ox,y:at.y,z:at.z-oy};if(valid(tried))point=tried;}
   if(!point)break;
   const state=p.actor.player;state.position={...point};state.previous={...point};state.speed=0;state.heading=Math.atan2(at.x-point.x,at.z-point.z);
   p.pendingPedPlacement=undefined;if(p.collisionWait?.groundPending)p.collisionWait=undefined;
   p.body.setTranslation({x:point.x,y:point.y+.9,z:point.z},true);p.body.setNextKinematicTranslation({x:point.x,y:point.y+.9,z:point.z});p.collider.setTranslation({x:point.x,y:point.y+.9,z:point.z});
   p.impulse={x:0,z:0};p.scriptVelocity=undefined;p.retaliate=0;p.foe=undefined;p.fight=undefined;p.flee=0;p.fleePlayer=undefined;p.gunReact=undefined;p.evade=undefined;p.carReact=undefined;p.event=undefined;p.air=undefined;p.holdPosition=undefined;
   p.areaCode=area??0;onWarp?.(p);warped++;
  }
  return warped;
 }
 /** RemoveAllRandomPeds uses CanBeDeleted: a dismounted crew member is no longer protected by its car. */
 removeAllRandomPeds(){this.people=this.people.filter(p=>{if(!this.canDeleteWorldPed(p))return true;this.remove(p);return false;});}
 dispose(){this.disposed=true;for(const p of this.people)this.remove(p);this.people=[];}
}
