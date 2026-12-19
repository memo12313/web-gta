import {playScriptRiderDeath,scriptRiderDeath} from './vehicle/scriptRiderDeath';
import {PartyMode} from './multiplayer/PartyMode';
import {CHEAT_ALL_TAXIS_NITRO} from './engine/ScmCheats';
import {scriptRiderShot,type ScriptRiderDamageState} from './vehicle/scriptRiderShot';
import {scriptPedDamage} from './ped/damage';
import {physicalCanBeDamaged} from './combat/nativePhysicalProofs';
import {playerBikeHit,playerSeatHeadHit} from './vehicle/playerSeatShot';
import {pedReactionMotion,setCharacterAnim} from './animation/pedReactionMotion';
import {respondToVehicleDeath} from './simulation/nativeVehicleDied';
import {nativeQuaternionBasis,vehicleQuaternionRotation,type NativeVehicleBasis} from './simulation/nativeVehicleQuaternion';
import {taxiLights} from './render/taxiLights';
import {objectAttachmentsIgnore} from './simulation/nativeObjectIntersection';
import {STAT_TOTAL_SHOPPING_BUDGET} from './engine/ScmShopping';
import {ScmGarages,garageFootprint,isCarSprayable,STAT_VEHICLE_RESPRAYS,type StoredCar} from './engine/ScmGarages';
import {giveScriptMeleeAttack} from './simulation/nativeMelee';
import {carBombEvents} from './vehicle/nativeCarBomb';
import {restoreStoredParts,storedPlacement,storeVehicle} from './simulation/storedVehicles';
import {unpackStoredPaintjob} from './vehicle/nativeVehicleRemap';
import {nitroBoostsFor,vehicleModSlot} from './vehicle/nativeVehicleUpgrades';
import {playerFootstepSoundLevel,type SoundQuietEvent} from './ped/nativeSoundEvents';
import {NativeWeaponAudio} from './audio/native/NativeWeaponAudio';
import {ENTRY_RANGE,type EntryTarget,vehicleForEntry} from './simulation/nativeCarChoice';
import {VitalStats} from './ui/VitalStats';
import {statUpdateBar,statNameKey} from './ui/nativeStatUpdate';
import {nativeLungCapacity} from './simulation/nativeLungCapacity';
import {nativeSprintCapacity,SPRINT_MODE} from './simulation/nativePlayerSprint';
import {bmxPlayerPedalPower} from './simulation/nativeBmxPedalControl';
import {nativeBodyMovementModifier} from './simulation/nativeBodyMovement';
import {FALLEN_LAMPPOST_SOLVER_GROUPS} from './simulation/solverGroups';
import {carRollsOverProp} from './simulation/vehiclePropContacts';
import {controlNameOf,controlNaming,controlsNamedIn,gxtHudText,gxtText,insertNumbers,loadedText,setControlNaming,setTouchText,useTouchControlNames} from './assets/gxt';
import {scriptVehicleAttackTarget} from './simulation/scriptVehicleAttackTarget';
import {ScriptTextLayer} from './ui/ScriptTextLayer';
import {populationOutsideView} from './render/populationVisibility';
import {PED_BOUND_RADIUS} from './ped/nativePedScanner';
import {generateCarCreationCoors2,newCarCreationCache} from './simulation/nativeCarCreationCoors';
import {NativeHunger} from './simulation/nativeHunger';
import {turnToward} from './simulation/nativePlayerLocomotion';
import {NativeParachuteTimer,WEAPON_PARACHUTE} from './simulation/nativeParachuteTimer';
import {sphereTouchingVehicle} from './vehicle/sphereTouchingVehicle';
import {NativeStatReactions,readActionReactionStats,STAT_BIKE_SKILL,swimTrainingActive} from './simulation/nativeStatReactions';
import {NativeBodyExercise,applyBodyExercise} from './simulation/nativeBodyExercise';
import {NativeDrivingTraining} from './simulation/nativeDrivingTraining';
import {NativeCyclingTraining} from './simulation/nativeCyclingTraining';
import {NativeMotorbikeTraining,motorbikeTrainingMoving} from './simulation/nativeMotorbikeTraining';
import {bikeContactPointCount} from './simulation/nativeBikeControls';
import {STAT_CALORIES,STAT_CITY_UNLOCKED,STAT_COST_OF_PROPERTY_DAMAGED,STAT_KILLS_SINCE_LAST_CHECKPOINT,STAT_MONEY_SPENT_ON_PROPERTY,STAT_MAX_HEALTH,STAT_PEOPLE_YOUVE_WASTED,STAT_PROGRESS_MADE,STAT_TOTAL_RESPECT,ScmStats} from './engine/ScmGameState';
import {NativeShinyTexts} from './render/NativeShinyTexts';
import {pedSignalQuad,type ShinyQuad} from './world/nativeShinyTexts';
import {nativeWeaponMovement} from './weapons/nativeWeaponMovement';
import {Progression,readCheckpointSlot,PROGRESSION_SHARED_KEY,PROGRESSION_STORAGE_KEY,type CheckpointSlot} from './simulation/Progression';
import {captureShoppingCheckpoint,restoreShoppingCheckpoint} from './simulation/shoppingCheckpoint';
import {captureIntroCheckpoint,hasIntroStoryProgress,restoreIntroCheckpoint} from './simulation/introCheckpoint';
import type {RoadTrafficHazards,WeavePed,WeaveTraffic,WeaveVehicle} from './vehicle/nativeCarCtrl';
/** A script heading, degrees clockwise from north, as the yaw the browser turns bodies by. */
const scriptYaw=(degrees:number)=>degrees*Math.PI/180+Math.PI;
/** SET_CHAR_ROTATION's x and y in degrees as a tilt in radians, none when both are nought. */
const scriptTilt=(x:number,y:number)=>x||y?{x:x*Math.PI/180,y:y*Math.PI/180}:undefined;
/** A script car heading (degrees, 0 facing north) as the body's rotation about the up axis. A car's front is its body's
 * -z, which a rotation of nothing already points north, so the angle is the heading itself; scriptYaw's half turn is for
 * the ped headings, which measure the facing from the renderer's +z. */
const scriptCarRotation=(degrees:number)=>degrees*Math.PI/180;
// DESERT5's takeoff lesson starts at the eastern end of the runway, heading west.
const VERDANT_MEADOWS_DEPARTURE={x:Math.fround(321.52),y:Math.fround(2502.31),heading:scriptCarRotation(90)};
const toNative=(v:{x:number;y:number;z:number})=>({x:v.x,y:-v.z,z:v.y});
/** A held vehicle exposes the script's move speed until its physics pass clears it. */
function scriptVehicleMotion(entity:unknown){
 const vehicle=entity as ScriptCar,body=vehicle.car.body;
 return vehicle.frozen?frozenVehicleLinearVelocity(body):body.linvel();
}
function scriptVehicleVelocity(entity:unknown){return toNative(scriptVehicleMotion(entity));}
function scriptVehicleSpeed(entity:unknown){
 const v=scriptVehicleMotion(entity);
 return Math.hypot(v.x,v.y,v.z);
}
// CTheScripts::IsPedStopped and IsVehicleStopped use 0.01 units per 50 Hz tick.
// A frozen body can carry a scripted velocity for release without moving yet.
function scriptVehicleStopped(entity:unknown){
 return (entity as ScriptCar).frozen||scriptVehicleSpeed(entity)<=.5;
}
/** A ped a script made inside a car. It never walks: it rides where the car goes, and the occupant renderer
 * draws it in its seat. CPopulation::AddPedInCar makes one of these rather than a ped on the ground. */
interface ScriptRider extends ScriptRiderDamageState{rider:true;model:number|string;car:import('./simulation/WorldCar').WorldCar;
 populationSeat?:PopulationScriptSeat;
 /** TASK_DRIVE_BY: the rider leans out and fires (scriptDriveBy). */
 driveBy?:import('./simulation/scriptDriveBy').ScriptDriveBy;
 weapon?:{type:number;ammo:number;asset?:import('./weapons/assets').WeaponAssets['asset']};
 seat:number|'driver';headingChange?:number;heading:number;accuracy:number;gone:boolean;
 /** CTaskSimpleDieInCar plays CAR_dead_LHS/RHS and holds its last pose. */
 diedInSeat?:boolean;seatedDeathAt?:number;renderScorched?:boolean;drowned?:boolean;
 deathExit?:{at:number;task?:ScriptCarTaskHandle};
 arrested?:boolean;
 exitingSeat?:boolean;
 /** bCanBeShotInVehicle (SET_CHAR_CAN_BE_SHOT_IN_VEHICLE), on unless a script turns it off. */
 canBeShotInVehicle?:boolean;cantBeDraggedOut?:boolean;neverTargeted?:boolean;stayInSamePlace?:boolean;stayOnBike?:boolean;
 wantedByPolice?:boolean;
 /** bNoCriticalHits (SET_CHAR_SUFFERS_CRITICAL_HITS off). */
 noCriticalHits?:boolean;
 /** The drive-by is the group's answer to a threat (CTaskAllocatorKillThreatsDriveby), not the script's, and on whom. */
 groupDriveBy?:string;
 /** CPed's m_nPedType (CREATE_CHAR_INSIDE_CAR's, or that of the body it got in as), its m_acquaintance once a script has
  * edited it, and the decision maker a script gave it: CPed is one object in its car and out of it, so they are kept
  * while it rides and handed on to the body it gets out as. */
 pedType?:string;acquaintance?:NativeAcquaintance;decisionMaker?:number;threatScanner?:PedThreatScanSettings;
 modelDecisionMaker?:number;
 /** SET_SENSE_RANGE's seeing and hearing range, kept as the walker keeps it. */
 ranges?:{informFriends?:number;followNodeThreshold?:number;sense?:number};
 /** The hate it answers with CTaskSimpleGangDriveBy (nativeRiderThreat): the threat, the abort range, whether the
  * threat has come within it, and the drive-by given; and when it next scans. */
 threat?:{position:()=>{x:number;y:number;z:number}|undefined;range:number;cameWithin:boolean;driveBy:import('./simulation/scriptDriveBy').ScriptDriveBy};
 nextThreatScanMs?:number;
 /** Where on the car the ped hangs, in the car's own axes, for one attached rather than seated. */
 offset?:{x:number;y:number;z:number};attachmentId?:number;
 /** An attached ped that stands (the hot-dog vendor) and the quarter turn he faces off the car's front. */
 stand?:boolean;facing?:number;
 /** TASK_PLAY_ANIM while riding: the loaded clip, its start time, and how it ends. */
 clip?:{name:string;animation?:import('./assets/ifp').NativeAnimation;started:number;loop:boolean;hold:boolean;seconds:number;failed?:boolean};
 shuffle?:{waiting:boolean;pose?:{clip:import('./assets/ifp').NativeAnimation;key:string;started:number;reverse:boolean;
  from:ReturnType<typeof shuffleAnchor>;to:ReturnType<typeof shuffleAnchor>}};
}
/** Keep the clip's root motion while aligning its endpoints to the car's own seat dummies. */
function shuffleAnchor(car:ScriptCar,seat:ScriptRider['seat'],root:Float32Array|undefined,at:number){
 const {local,headingOffset=0}=car.seatPose(seat),x=root?.[at]??0,y=root?.[at+1]??0,z=root?.[at+2]??0;
 const c=Math.cos(headingOffset),s=Math.sin(headingOffset);
 return {x:local.x-x*c+y*s,y:local.y-x*s-y*c,z:local.z-z,headingOffset};
}
const scriptRiders=new Set<ScriptRider>();
let nextScriptAttachmentId=0;
const asRider=(entity:unknown)=>(entity as ScriptRider|undefined)?.rider?entity as ScriptRider:undefined;
function scriptPillion(bike:unknown){
 for(const rider of scriptRiders)
  if(rider.car===bike&&rider.seat===0&&!rider.offset&&!rider.gone)return rider;
 return undefined;
}
function scriptRiderInSeat(car:ScriptCar,seat:ScriptRider['seat']){
 for(const rider of scriptRiders)if(rider.car===car&&rider.seat===seat&&!rider.offset&&!rider.gone&&!rider.exitingSeat)return rider;
 return undefined;
}
function scriptRiderClip(ped:unknown,animation:string){
 const clip=asRider(ped)?.clip;
 return clip?.animation&&clip.name===animation.toLowerCase()?{clip,duration:clip.animation.duration}:undefined;
}
function scriptRiderClipTime(clip:NonNullable<ScriptRider['clip']>,duration:number,nowMs:number){
 if(duration<=0)return 0;
 const elapsed=Math.max(0,(nowMs-clip.started)/1000);
 return clip.loop?elapsed%duration:Math.min(elapsed,duration);
}
/** A script vehicle that is a car (WorldCar) rather than a bike, boat, aircraft or train carriage. */
const isScriptCar=(v:unknown):v is import('./simulation/WorldCar').WorldCar=>!!v&&typeof (v as {setPedInAsDriver?:unknown}).setPedInAsDriver==='function';
const isScriptBike=(v:unknown):v is import('./simulation/WorldBike').WorldBike=>!!v&&typeof (v as {riderPose?:unknown}).riderPose==='function';
function scriptRiderPoseKey(rider:ScriptRider){
 const slot=rider.offset?`on:${rider.attachmentId}`:isScriptBike(rider.car)&&rider.seat!=='driver'?'pillion':rider.seat;
 return `script:${rider.car.car.body.handle}:${slot}`;
}
/** A script vehicle CAutoPilot drives: a car, or a bike, whose rider takes the autopilot's pedals. */
const isScriptDrivable=(v:unknown):v is ScriptCar|import('./simulation/WorldBike').WorldBike=>isScriptCar(v)||isScriptBike(v);
/** The riders the occupant renderer should draw this frame, at their seat dummies or explicit attachment offsets.
 * A rider whose car has gone stops riding. */
/** `driveBy` gives the drive-by clips and gun a leaning rider needs, once the gang drive-bys have loaded them. */
function scriptOccupantPoses(driveBy?:{clip:(name:string)=>import('./assets/ifp').NativeAnimation|undefined},
 bikeClip?:(block:string,name:string)=>import('./assets/ifp').NativeAnimation|undefined,nowMs=0){
 const poses:import('./render/VehicleOccupants').OccupantPose[]=[];
 for(const rider of scriptRiders){
  const add=(pose:import('./render/VehicleOccupants').OccupantPose)=>poses.push({...pose,renderWithVehicle:!rider.offset,insideVehicle:!rider.offset,scorched:!!rider.renderScorched});
  if(rider.gone||rider.car.disposed||rider.health<=0&&!rider.diedInSeat&&!rider.deathExit){scriptRiders.delete(rider);continue;}
  if(rider.exitingSeat)continue;
  const deadPose=rider.diedInSeat?{clip:rider.seat==='driver'?'car_dead_lhs':'car_dead_rhs',
   seconds:rider.seatedDeathAt===undefined?1e6:Math.max(0,(nowMs-rider.seatedDeathAt)/1000)}:undefined;
  // A partial script gesture has no root or pelvis. Keep the live riding pose underneath it.
  const own=rider.clip?.animation,played=own&&rider.clip?{clip:rider.clip.name,animation:own,seconds:scriptRiderClipTime(rider.clip,own.duration,nowMs)}:undefined;
  const vehicle:unknown=rider.car;
  if(rider.offset&&vehicle instanceof WorldTrain){
   add({key:scriptRiderPoseKey(rider),car:vehicle,model:rider.model,local:rider.offset,headingOffset:rider.facing,
    ...(played??{clip:'idle_stance',seconds:0})});
   continue;
  }
  // A bike's rider sits on the saddle with the ride group's clip, as the player does: still, riding or pedalling by
  // the bike's speed.
  const bike=rider.car as unknown as Partial<import('./simulation/WorldBike').WorldBike>;
  if(!isScriptCar(rider.car)&&typeof bike.riderPose==='function'&&bike.car&&!rider.offset&&deadPose){
   const driver=rider.seat==='driver',local=driver?bike.riderPose().seat:bike.backSeat?.();
   if(local)add({key:`script:${bike.car.body.handle}:${driver?'driver':'pillion'}`,car:bike as import('./render/VehicleOccupants').OccupantVehicle,model:rider.model,local,...deadPose});
   continue;
  }
  if(!isScriptCar(rider.car)&&typeof bike.riderPose==='function'&&bike.car&&!rider.offset&&rider.seat==='driver'){
   const pose=bike.riderPose(),motion=seatedMotion(ridingMotion(pose,bikeClip),played);
   if(pose.seat&&motion)add({key:scriptRiderPoseKey(rider),car:rider.car,model:rider.model,local:pose.seat,...motion});
   continue;
  }
  // The pillion (pPassengers[0]) sits at the model's ped_backseat (SetPedPositionInCar), holding the ride group's
  // BIKE_PASSENGER (iOS 0x1003d6134 blends it from GetRideAnimData's group); a bike without a rear dummy has none.
  // TWAR7's OG Loc rode CJ's PCJ-600 unseen.
  if(!isScriptCar(rider.car)&&typeof bike.riderPose==='function'&&typeof bike.backSeat==='function'&&bike.car&&!rider.offset&&rider.seat!=='driver'){
   const seat=bike.backSeat(),ride=bike.riderPose(),block=ride.block,name=ride.passenger,clip=seat&&block?bikeClip?.(block,name):undefined;
   // A pillion's drive-by (TWAR7's OG Loc at Freddy): BIKE_DBZ's clip (bike_dbz.ifp) toward where it aims, the gun in hand.
   const d=rider.driveBy,aim=d?.aimPoint;
   if(seat&&d&&aim){
    const b=bike.car.body.translation(),q=bike.car.body.rotation(),f=new Vector3(0,0,-1).applyQuaternion(new Quaternion(q.x,q.y,q.z,q.w));
    const lean=pillionDriveByClip(Math.atan2(-f.x,-f.z),Math.atan2(-(aim.x-b.x),-(aim.z-b.z))),anim=lean?bikeClip?.('bike_dbz',lean):undefined;
    if(lean&&anim&&anim.duration>0){add({key:`script:${bike.car.body.handle}:pillion`,car:bike as import('./render/VehicleOccupants').OccupantVehicle,model:rider.model,local:seat,clip:lean,seconds:Math.min(d.poseSeconds,anim.duration),animation:anim,gun:rider.weapon?.asset});continue;}
   }
   const motion=seatedMotion(clip?{clip:name,seconds:clip.duration,animation:clip}:undefined,played);
   if(seat&&motion)add({key:scriptRiderPoseKey(rider),car:rider.car,model:rider.model,local:seat,...motion});
   continue;
  }
  // A boat's or an aircraft's rider sits where GetSeatPositionInVehicle (iOS 0x10032bd40) puts him, in the clip
  // AddInCarAnim (iOS 0x1003e9754) blends: a boat's driver stands in DRIVE_BOAT, or sits in CAR_SIT in a boat with
  // m_bSitInBoat; anyone else sits in CAR_SIT, or CAR_SITP as a passenger (CAR_LSIT / CAR_SITPLO in a low one). Only
  // the player's ride runs ProcessDrivingAnims over it. A boat's first passenger shares the driver's point, as natively.
  const onVessel=rider.offset?undefined:vesselSeat(rider.car,rider.seat);
  if(onVessel){
   const {vessel,local}=onVessel,boat=vessel instanceof WorldBoat,driver=rider.seat==='driver';
   const key=`script:${vessel.car.body.handle}:${rider.seat}`;
   if(deadPose)add({key,car:vessel,model:rider.model,local,...deadPose});
   else add({key,car:vessel,model:rider.model,local,...seatedMotion({clip:driver&&boat?(vessel.modelFlags&MODEL_FLAG.sitInBoat?'car_sit':'drive_boat'):sitClip(vessel.modelFlags,driver),seconds:0},played)!});
   continue;
  }
  if(!isScriptCar(rider.car))continue;
  // Attachments keep their explicit offset; seated riders share GetSeatPositionInVehicle with bullet targeting.
  const seatFrame=rider.offset?{local:rider.offset,headingOffset:rider.facing}:rider.car.seatPose(rider.seat);
  if(deadPose&&!rider.offset){add({key:`script:${rider.car.car.body.handle}:${rider.seat}`,car:rider.car,model:rider.model,...seatFrame,...deadPose});continue;}
  const shuffle=rider.shuffle?.pose;
  if(shuffle){
   const {from,to,clip}=shuffle,elapsed=Math.min(clip.duration,Math.max(0,(nowMs-shuffle.started)/1000)),u=elapsed/clip.duration;
   add({key:scriptRiderPoseKey(rider),car:rider.car,model:rider.model,
    local:{x:from.x+(to.x-from.x)*u,y:from.y+(to.y-from.y)*u,z:from.z+(to.z-from.z)*u},
    headingOffset:from.headingOffset+(to.headingOffset-from.headingOffset)*u,
    clip:shuffle.key,animation:clip,seconds:shuffle.reverse?clip.duration-elapsed:elapsed});
   continue;
  }
  const d=rider.driveBy,clipName=d&&(d.style!==4&&d.style!==7||d.aimSide)?scriptDriveByCarClip(d):undefined,clip=clipName?driveBy?.clip(clipName):undefined;
  if(d&&clip&&clip.duration>0&&!rider.offset){
   add({key:`script:${rider.car.car.body.handle}:${rider.seat}`,car:rider.car,model:rider.model,...seatFrame,clip:clipName!,seconds:Math.min(d.poseSeconds,clip.duration),animation:clip,carAim:d.carAim,gun:rider.weapon?.asset});
   continue;
  }
  add({key:scriptRiderPoseKey(rider),car:rider.car,
   model:rider.model,...seatFrame,...seatedMotion({clip:rider.offset?(rider.stand?'idle_stance':'car_sit'):sitClip(rider.car.modelFlags,rider.seat==='driver'),seconds:0},played)!});
 }
 return poses;
}
/** A rider's seat point on a boat or an aircraft (GetSeatPositionInVehicle), or nothing for any other vehicle. */
function vesselSeat(ridden:unknown,seat:'driver'|number){
 if(!(ridden instanceof WorldBoat||ridden instanceof WorldPlane))return undefined;
 const frames=ridden.assets.model?.frames;
 return {vessel:ridden,local:nativeSeatPosition({front:modelDummy(frames,'ped_frontseat'),back:modelDummy(frames,'ped_backseat'),boat:ridden instanceof WorldBoat},seat)};
}
/** SET_CAR_COORDINATES and a seated SET_CHAR_COORDINATES both place the
 * base on the requested floor. Solid bicycle tyres extend below the hull. */
function scriptVehicleBaseOffset(vehicle:unknown){
 if(isScriptBike(vehicle)||vehicle instanceof WorldPlane)return vehicle.baseOffset;
 if(isScriptCar(vehicle))return -vehicle.nativeBody.boundsMin.z;
 if(vehicle instanceof WorldBoat)return -vehicle.assets.collision!.bounds.min[2];
 return 0;
}
/** The actual seated ped matrix; script coordinate/heading commands deliberately use the vehicle's instead. */
function seatedPedMatrix(car:unknown,seat:'driver'|number){
 if(!(isScriptCar(car)||isScriptBike(car)||car instanceof WorldBoat||car instanceof WorldPlane)||car.disposed)return undefined;
 let frame:{local:{x:number;y:number;z:number};headingOffset?:number};
 if(isScriptCar(car))frame=car.seatPose(seat);
 else if(isScriptBike(car))frame={local:nativeSeatPosition({front:car.seat(),back:car.backSeat(),bike:!car.quad,quad:car.quad},seat)};
 else frame={local:vesselSeat(car,seat)!.local};
 return nativeSeatedPedMatrix(car.car.body.translation(),car.car.body.rotation(),frame.local,{headingOffset:frame.headingOffset,...(isScriptBike(car)?{bikeLean:car.lean,boundsMinZ:car.assets.collision.bounds.min[2]}:{})});
}
function riderPedOrigin(rider:ScriptRider){
 const {car,offset}=rider;
 if(car.disposed)return undefined;
 return offset?nativeSeatedPedMatrix(car.car.body.translation(),car.car.body.rotation(),offset).position:seatedPedMatrix(car,rider.seat)?.position;
}
/** The browser's walking ped behind a script handle, or nothing when the handle names a ped that rides. */
const onFoot=(entity:unknown)=>asRider(entity)?undefined:entity as import('./simulation/WorldPedestrians').Pedestrian|undefined;
import {canPedStepOutCar,dieInCarPlan,DIE_IN_CAR_OFFSET_MS,OCCUPANT_HEAD_LIFT} from './vehicle/nativeDieInCar';
import {modelDummy,nativeSeatPosition} from './vehicle/nativeSeatPosition';
import {VehicleOccupants,ridingMotion,seatedMotion} from './render/VehicleOccupants';
import {SirenLights} from './render/SirenLights';
import {Skidmarks} from './render/Skidmarks';
import {BoatWakes} from './render/BoatWakes';
import {CarEntry,nativeRideAnims,nativeSteerOverlay,type PopulationScriptSeat} from './simulation/CarEntry';
import {BikeApproach} from './simulation/BikeApproach';
import {BikeMount,bikeCanStepOut,bikeDoorApproachPoint,bikeTooFastToBoard} from './simulation/BikeMount';
import {MODEL_FLAG,sitClip} from './simulation/nativeDoor';
import {nativeSeatedPedMatrix} from './simulation/nativeSeatedPedMatrix';
import {STAT as PICKUP_STAT,WorldPickups} from './simulation/WorldPickups';
import {stopPlayerSwim,updatePlayerSwim} from './simulation/playerSwim';
import {vehicleDestroyed} from './simulation/vehicleDestroyed';
import {PLAYER_MOTION_CLIPS,playerMotionGroupToLoad} from './ped/playerMotionGroup';
import {stylePlayerHair} from './assets/playerHair';
import {PlayerAppearance,playerAppearance} from './assets/playerAppearance';
import {addVehicleDirectionalLights,vehicleLightsStatus} from './simulation/nativeVehicleLights';
import {nativeBikeBumperCamera} from './render/nativeBikeBumperCamera';
import {nativeVehicleBumperLook} from './render/nativeVehicleBumperLook';
import {nativeVehicleBumperSource} from './render/nativeVehicleBumperSource';
/** ProcessDrivingAnims: low first, standing boat set, then the original-PC car skill sets for a seated boat. */
function boatRideAnims(boat:{modelFlags:number;body:{linvel():{x:number;y:number;z:number}}},drivingSkill:number){
 const v=boat.body.linvel();
 return nativeRideAnims({low:!!(boat.modelFlags&MODEL_FLAG.low),boat:true,sitInBoat:!!(boat.modelFlags&MODEL_FLAG.sitInBoat),kart:false,truck:false,drivingSkill,speed:Math.hypot(v.x,v.y,v.z),velocity:[v.x/50,-v.z/50,v.y/50]});
}
import {WorldPlane,advancePlaneEntry,planeEntrySlots,type AircraftWheelLight} from './simulation/WorldPlane';
import {HELI_ROTOR_FULL} from './simulation/nativeFlyingControl';
import {WorldPolice,DEFAULT_COP_MODEL,COP_BIKE_MODEL,COP_BIKER_MODEL,policeCruiseSpeed} from './simulation/WorldPolice';
import {specialVehicleOccupant} from './simulation/nativeCarDrivers';
import {waitingCopSpot,waitingCoppers} from './police/waitingCoppers';
import {scalePedLimits,scalePedTargets} from './assets/populationCycle';
import {WEAPONS} from './weapons/catalog';
import {WeaponDrops} from './simulation/WeaponDrops';
import {MoneyDrops} from './simulation/MoneyDrops';
import {nativeWeatherRegion,WEATHER_REGION} from './world/weatherRegion';
import {CRIME,LAW_ENFORCEMENT_MODELS} from './simulation/nativeWanted';
import {GangWars,GANG_COLOURS,attackBlipSprite,attackWaveComposition} from './simulation/GangWars';
import {HeadlightBeams} from './render/HeadlightBeams';
import {SearchlightBeams} from './render/SearchlightBeams';
import {SPARK} from './simulation/fx/nativeFxEffects';
import {FRAME_LIMITER_FPS,MENU_FPS,frameDue,readDisplaySettings,saveDisplaySettings,type DisplaySettings,type FramePacer} from './core/frameLimiter';
import {getUpClip,getUpBlockedBy,isFrontClip,stuckUnderCarDamage,GET_UP_CLEAR_RADIUS} from './ped/nativeGetUp';
import {WaterCannon,initialCannonAim,stepFireTruckAim,cannonDirection,cannonEmission,CANNON_MODELS,CANNON_DEFAULT_NOZZLE,type CannonAim} from './simulation/nativeWaterCannon';
import {initialTankTurret,stepTankTurret,stepTankTurretPad,tankShotDirection,tankDefaultMuzzle,TANK_FIRE_INTERVAL_MS,TANK_SHOT_RANGE,TANK_RECOIL,type TankTurret} from './simulation/nativeTankControl';
import {carLightPools} from './render/carLightPools';
import {pedTypeAtLeastDealer,playerKilledADealer,updateDealerStrengths} from './simulation/nativePopCycleEvents';
import {CHEATS,megaPunchBlow,playerWeaponProofCheat,type CheatName,type PopulationTheme} from './simulation/nativeCheats';
import {rightDoorAlignSlot,vehicleAnimation,VEHICLE_ANIM,VEHICLE_ANIM_GROUP_TABLES} from './assets/vehicleAnimGroups';
import {stepFogReduction} from './world/nativeFogReduction';
import {VehicleAnimationLibrary} from './assets/vehicleAnimations';
import {WantedSystem} from './simulation/WantedSystem';
import {NEWS_HELI_MODEL,POLICE_HELI_MODEL} from './simulation/policeHeli';
import {WantedHud} from './ui/WantedHud';
import {hudAmmoText} from './ui/nativeAmmoText';
import {radarRange,regroupInstruction} from './ui/nativeRadar';
import {carsStrikePlayer} from './simulation/playerCarHit';
import {WeaponSystem,playerAimReach,SEATED_HEAD_OFFSET,seatedHeadPoint,type AttachedTarget,type ShotCreator,type SeatedTarget,type SeatedVehicle} from './weapons/WeaponSystem';
import type {NpcBulletShooter} from './weapons/skinnedPedBulletLine';
import {bulletLine} from './weapons/bulletLine';
import {aimVisible} from './input/aimVisibility';
import {AIM_CROSSHAIR_NDC,pickAimTarget} from './input/aimAssist';
import {WeaponView} from './weapons/WeaponView';
import {WorldFx,type WadeWalker} from './simulation/fx/WorldFx';
import {NativeWeather,WEATHER} from './world/nativeWeather';
import {NativeWeatherEffects} from './render/NativeWeatherEffects';
import {NativeRoadsigns} from './render/NativeRoadsigns';
import {NativeOcclusion,type OcclusionCamera} from './world/nativeOcclusion';
import {NativePostEffects,type VisionMode} from './render/NativePostEffects';
import {NativeVolumetricClouds} from './render/NativeVolumetricClouds';
import {NativeEscalators} from './render/NativeEscalators';
import {openEscalatorAssets} from './assets/escalatorAssets';
import {lightingFromCol,screenExtraMult,SCREEN_EXTRA_MULT_INITIAL} from './world/nativePostEffects';
import {DEFAULT_COLLISION_LIGHT,nativeContactBrightness} from './assets/collisionLighting';
import {decodeNamedTextures} from './assets/modelTextures';
import {NativeMovingFog} from './render/NativeMovingFog';
import {playHornIfNecessary} from './simulation/nativeCarHorn';
import {ACQUAINTANCE_EYE_HEIGHT,maxGroupMembers} from './simulation/nativePopulation';
import {Frustum,Matrix4,Object3D,Quaternion,Sphere,Vector2,Vector3} from 'three';
import {StuntJumps} from './simulation/StuntJumps';
/** Reused aim-direction scratch: WeaponSystem.tick copies it, fire/driveby read it synchronously. */
const scratchAim = new Vector3();
const scratchSpine = new Vector3(),scratchPoolFront = new Vector3(),scratchCameraFront = new Vector3();
const scratchLampForward=new Vector3(),scratchLampRight=new Vector3();
const scriptVelocity = new Vector3(),scriptVehicleRotation = new Quaternion();
import type {ScmSavePoint} from './assets/scmSavePoints';
import type {FlightSchoolLayout} from './assets/scmFlightSchool';
import {checkpointHealth,nativeSaveEffects} from './simulation/nativeSaveEffects';
import {BMX_MODELS,nativeVehicleAppearance} from './vehicle/nativeVehicleAppearance';
import {AE_FRONTEND} from './audio/native/NativeFrontendAudio';
import {VEHICLE_AUDIO_TYPE_FOR_NAME} from './audio/native/NativePoliceScanner';
import {VEHICLE_AUDIO_SETTINGS} from './audio/native/vehicleAudioSettings';
import {HUD_COLOURS} from './ui/nativeHudColours';
import {PICKUP_TYPE,pickupCategory,propertyKey} from './assets/pickupTypes';
import {Arsenal} from './weapons/Arsenal';
import {WorldTraffic} from './simulation/WorldTraffic';
import {roadVehicleView,roadVehicles} from './simulation/roadTraffic';
import type {WorldPedestrians,Pedestrian} from './simulation/WorldPedestrians';
import type {DeferredScriptGround} from './simulation/fixedGround';
import {bulletProofVestStops,isInstantHitGun} from './ped/bulletProofs';
import {npcPedCanDamagePlayer} from './ped/nativeNpcPlayerDamage';
import {PlayerScriptTasks} from './simulation/playerScriptTasks';
import {carDoorInRange} from './simulation/nativeScriptedPedTasks';
import {PlayerPhone} from './simulation/PlayerPhone';
import {ScriptCarMissions,TEMPACT,type ScriptCarTaskHandle,type ScriptVehicleTarget} from './simulation/ScriptCarMissions';
import {EVENT,EVENT_PRIORITY,RELATIONSHIP,TASK,makeDecision,type SeatedVehicleEvent} from './ped/nativeDecisionMaker';
import {NativeDriveTargetScan,type DriveTargetScanWorld} from './ped/nativeDriveTargetScan';
import {ScriptObjectViews} from './simulation/ScriptObjectViews';
import {ScmEntityPending,ScmScenePending,UnsupportedScmCommand} from './engine/scmErrors';
import type {ScmThread} from './engine/ScmThread';
import {NativeBuildingSwaps,buildingPlacementKey,closestBuildingForSwap,sceneBuildings,replaceSceneBuildingModels} from './simulation/nativeBuildingSwap';
import {PermanentObjectPlacements} from './assets/permanentObjectPlacements';
import {sourcePlacementKey} from './assets/sceneWindowPlan';
import {NativeMapVisibility,permanentTextPlacement} from './simulation/nativeMapVisibility';
import {populationAttractorOwners,type ObjectSearchPlacement} from './simulation/nativeObjectSearch';
import {instantHitIgnoredVehicle} from './ped/nativeVehicleTargeting';
import {frozenVehicleLinearVelocity,setScriptVehicleAngularVelocity,setScriptVehicleLinearVelocity,syncFrozenVehicle} from './simulation/nativeFrozenVehicle';
import {NativeRopes} from './render/NativeRopes';
import {ROPE_RENDER_RANGE} from './simulation/nativeRope';
import {CutscenePlayer} from './render/CutscenePlayer';
import {weaponById} from './weapons/catalog';
import {CAR_EXTINGUISHED_HEALTH} from './simulation/nativeCarDamage';
import {fxIdentity} from './simulation/fx/NativeFx';
import {showVehicleForArea,type VehicleVisibility} from './simulation/vehicleVisibility';
import type {WorldCar as ScriptCar} from './simulation/WorldCar';
import {carDamageHost} from './simulation/carDamageHost';
import {pedEnteredVehicleLeaveDelay} from './simulation/nativePedEnteredVehicle';
import {railTrackResistance} from './simulation/nativeSoftGround';
type WorldCarPad=ScriptCar['pad'];
import {nativeDayNightBalance} from './world/nativeDayNight';
import {StaticWorldProvider} from './assets/StaticWorldProvider';
import {scriptPointHasInterior} from './assets/scriptSceneArea';
import {openStaticWorld,preloadWorldManifest,setChunkCacheBudget} from './assets/staticWorldArchive';
import {setBuildingDualPass} from './assets/buildingAlpha';
import {modelBuildStats,setRetainedModels} from './assets/ModelObjects';
import {rehydrateResidentParts,residentModelsOf,type ResidentModel} from './assets/residentModels';
import {WORLD_START} from './assets/worldStart';
import {SceneRegionFollower,REGION_FAILURE_LIMIT,REGION_RETRY_MS} from './assets/sceneRegionFollower';
import type {SceneRegion} from './assets/sceneRegion';
import type {SceneDirection} from './assets/sceneDirection';
import {REQUEST_COLLISION_REACH,type CollisionRequestPoint} from './assets/requestedCollision';
import {inArea} from './engine/areaCode';
import {RequestedSceneCollision} from './simulation/RequestedSceneCollision';
import {readSurfaceMovementFlags,steepSlopeRefusesJump,surfaceBlocksSprint} from './simulation/nativeSurfaceMovement';
import {rapierClimbWorld} from './simulation/climbProbe';
import {WEAPON_FLAG,nativeWeaponInfo,nativeWeaponReloadMs,weaponUsedWithoutAmmo} from './weapons/weaponData';
import {ACQUAINTANCE_HATE,NATIVE_PED_TYPES,nativePedType,pedTypeInfo,pedTypeName,sameNonCivilianPedType,type Acquainted,type NativeAcquaintance} from './ped/nativeAcquaintance';
import {ACQUAINTANCE_RAISED_SECONDS,ACQUAINTANCE_SCAN_SECONDS,THREAT_DRIVE_BY_FREQUENCY,allowsScriptThreatScan,answersHateWithDriveBy,closestHated,senseRange,threatDriveByRange,type PedThreatScanSettings} from './simulation/nativeRiderThreat';
import {ScmDecisionMakers} from './engine/ScmDecisionMakers';
import {firstPersonMode} from './weapons/nativeFirstPerson';
import {loadHudSprites} from './ui/nativeHudSprites';
import {PLAYER_IDLE_CLIPS,PlayerIdles,loadPlayerIdles} from './assets/playerIdles';
import {CLIMB_CLIPS,testForClimb} from './ped/nativeClimb';
import {worldZoneAt} from './assets/worldZones';
import {zoneText} from './ui/nativeZoneText';
import {NativePlaceName} from './ui/nativePlaceName';
import {inPhotograph} from './weapons/nativePhotograph';
import {readSurfaceAudio,nativeFootstepCategory,wadingSurface} from './assets/surfaceAudio';
import {cityNoiseProbe,nativeAudioCamera,worldBikeAudioInput,worldBoatAudioInput,worldCarAudioInput,worldPlaneAudioInput,worldTrainAudioInput} from './audio/native/worldVehicleAudio';
import {AE} from './audio/native/NativeVehicleAudio';
import {NativeHornInput,NATIVE_SIREN_MODELS} from './audio/native/nativeHornInput';
import {carCollider,worldColliderSurface} from './audio/native/worldCollisionAudio';
import {SURFACE} from './audio/native/NativeCollisionAudio';
import {nativeCollisionSurface} from './simulation/nativeWheelSurface';
import {explosionDirection,explosionFalloff,explosionOnObject,explosionUnfreezes} from './combat/nativeExplosion';
import {ANIM_ID,PED_PIECE,PEDMOVE,WEAPON,browserLocalDirection,computeDamageEventAnim,computeDeathAnim,damageSourceFight,isPartialShotHit} from './combat/nativeDamageAnim';
import {WindowsCrtRandom} from './core/WindowsCrtRandom';
import {COL_DAMAGE_EFFECT,OBJECT_FX,bulletHitsObject,sniperHitsObject,pedHitsObject,newObjectState,objectDamage,objectDamagePlaysFx,type NativeObjectState} from './simulation/nativeObjectDamage';
import {GlassPanes,PANE_TYPE,isGlassDefinition,newGlassState,wasGlassHitByBullet,windowFrame,windowRespondsToCollision,windowRespondsToExplosion,windowRespondsToSoftCollision,type GlassState} from './simulation/nativeGlass';
import {GlassPanesView} from './render/GlassPanesView';
import {NativeBreakManager,rwMatrix} from './simulation/nativeBreakObject';
import {BreakPieces} from './render/BreakPieces';
import {nativePlacementMatrix} from './assets/placement';
import {nativeTexture} from './assets/nativeTexture';
import {loadSceneEnvironment} from './ui/loadSceneEnvironment';
import {sceneVegetationReader,type SceneVegetation} from './assets/nativeVegetationFolder';
import {bindLocalWater} from './ui/localWater';
import { NativeAmbienceTracks } from './audio/NativeAmbienceTracks';
import { painVoice } from './audio/native/painSpeech';
import { AudioSystem } from './audio/AudioSystem';
import { mobileTitle } from './ui/mobileTitle';
import { showTitleIntro } from './ui/titleIntro';
import { GAME_FRAME_MS, FixedClock, NATIVE_MAX_FRAME_SECONDS } from './core/FixedClock';
import { Input } from './input/Input';
import { GamepadInput } from './input/GamepadInput';
import { initialSceneWriter, registerShell } from './core/serviceWorker';
import { storagePanel } from './ui/storagePanel';
import { TouchControls, enterWidgetArt, goFullscreen, offerInstall, showHelpIcons, touchSettingsPanel, wantsTouchControls } from './input/TouchControls';
import { attackWidgetArt } from './input/nativeAttackWidgetArt';
import { DENSITY_SCALE, SIDE_MISSION_VEHICLES, readTouchSettings, resolutionRatio, saveTouchSettings } from './input/touchSettings';
import { ScreenAwake, SCREEN_IDLE_MS, screenIdle } from './input/screenAwake';
import { keepStorage, openedInstalled } from './core/persistentStorage';
import { installRapierTombstones } from './simulation/rapierTombstones';
import { installRapierUnfilteredQueries } from './simulation/rapierUnfilteredQueries';
import { LocalTimecycle, visionLighting } from './world/LocalTimecycle';
import { bindLocalLighting } from './ui/localLighting';
import {bindLocalObjectData} from './ui/localObjectData';
import {bindLocalSunTexture} from './ui/localSunTexture';
import { NativeMap } from './ui/NativeMap';
import { Hud } from './ui/Hud';
import {HUD_ITEM,hudFlashOff} from './ui/nativeHudBars';
import {elementSize} from './ui/elementSize';
import {CREDIT_LINES} from './engine/ScmCredits';
import {CREDITS_IOS_TEXT} from './assets/creditsTable';
import { NativeGameLogic, STAT_DAYS_PASSED_IN_GAME, GAMELOGIC_STATE_PLAYING, GAMELOGIC_STATE_WASTED, GAMELOGIC_STATE_BUSTED, SKIP_IN_PROGRESS, isForbiddenTerritory, shouldCheckForbiddenTerritory, type GameLogicWorld, type SkipWorld } from './simulation/nativeGameLogic';
import { LEVEL_COUNTRYSIDE, NativeRestart } from './simulation/nativeRestart';
import { ScmCameraFade } from './engine/ScmCameraFade';
import {MODE_FIXED} from './engine/ScmCamera';
import { NativeBirds } from './world/nativeBirds';
import { NativeBirdsMesh } from './render/NativeBirds';
import { MARKER3D, Native3dMarkers, type Marker3dContext } from './world/native3dMarkers';
import { Native3dMarkersMesh } from './render/Native3dMarkers';
import { NativeBrightLights } from './world/nativeBrightLights';
import { NativeCoronaReflections } from './render/NativeCoronaReflections';
import { NativeCoronaFlaresMesh } from './render/NativeCoronaFlares';
import { JETBALL_OFFSET, JETPACK_BONE, NativeJetPackView } from './render/NativeJetPackView';
import { projectCorona } from './render/coronaProjection';
import { GAME_CAMERA_FOV, windowedCameraProjection } from './render/cameraProjection';
import { FLARE, coronaFlares, type FlareSprite } from './world/nativeCoronaFlares';
import { NativeTagManager } from './world/nativeTagManager';
import { NativeSetPieces, type SetPieceRequest } from './simulation/nativeSetPieces';
import { NativePlaneTrails } from './world/nativePlaneTrails';
import { NativePlaneTrailsMesh } from './render/NativePlaneTrails';
import { NativeBulletTraces } from './weapons/nativeBulletTraces';
import { NativeImmediateTriangles } from './render/NativeImmediateTriangles';
import { NativeMotionBlurStreaks } from './weapons/nativeMotionBlurStreaks';
import { NativeBrightLightsMesh } from './render/NativeBrightLights';
import { sunReflection } from './world/nativeSunReflection';
import { NativeSunReflection } from './render/NativeSunReflection';
import { sampleSun } from './world/sun';
import { NativeCoronas,CORONA_TEXTURE_NAMES, coronaReflections as nativeCoronaReflections } from './world/nativeCoronas';
import { processLightsForEntity } from './world/nativeEntityLights';
import { TRAFFIC_LIGHT_MODELS, displayActualLight } from './world/nativeTrafficLightCoronas';
import { laRiotsActiveHere, nativeTrafficLights, setLaRiotsHere } from './world/nativeTrafficLights';
import { NativeWorldCoronas } from './render/NativeWorldCoronas';
import { NativeLightPools } from './render/NativeLightPools';
import {drawsRealTimeShadow} from './render/NativeCharacterShadow';
import {extraPlayerShadows,pedShadowPool} from './render/nativePedShadows';
import {fxQuality,playerRealTimeShadow,setFxQuality,setRealTimeShadows} from './simulation/fx/fxQuality';
import {DRAW_DISTANCE_DEFAULT,lodDistMultiplier,setDrawDistance,setViewDistance} from './render/lodDistance';
import {CAR_REFLECTIONS} from './assets/nativeCarEnvMap';
import {stickSteering} from './input/stickSteering';
import {touchHaptic} from './input/haptics';
import {roadShake,thunderShake} from './engine/nativePadShakes';
import {TouchQuality,QUALITY_PRESETS,devicePreset,type QualityContext} from './core/autoQuality';
import {scaledRatio} from './core/dynamicResolution';
/** The player's blob among the peds' (their ids are their own, from 0). */
const PLAYER_SHADOW_ID=-1;
import {fireGlow,missileGlow} from './combat/nativeFireGlow';
import {NativePermanentShadows,explosionScorch} from './render/nativePermanentShadows';
import {NativeScriptShadows} from './render/NativeScriptShadows';
import {NativeCullZones,fewerPedsLimits} from './world/nativeCullZones';
import {updateScriptPad} from './input/nativePadState';
import {ScriptButtonReads,touchActionsForReads,touchMenuActions} from './input/scriptButtons';
import {NativeHudBigMessages} from './ui/nativeHudBigMessages';
import {ScriptCarRecordingStore} from './simulation/scriptCarRecordings';
import {recordingVehicle,nativeMatrixOf,type RecordedVehicle} from './simulation/recordingBody';
import {startPlaybackRecordedCar} from './engine/carRecordingPlayback';
import {WorldTrain} from './simulation/WorldTrain';
import {WorldBoat} from './simulation/WorldBoat';
import {layoutMenu,menuItemAt} from './ui/nativeHudMenus';
import {copBikeDriveByClip,isPillionDriveByClip,newScriptDriveBy,pillionDriveByClip,scriptDriveByCarClip,stepScriptDriveBy,type DriveByEntityTarget,type ScriptDriveByWorld} from './simulation/scriptDriveBy';
import {applyStoredSwitches,markRoadNodeAsDontWander,switchRoadsOffInArea,unmarkAllRoadNodesAsDontWander} from './simulation/nativePathSwitches';
import {pathAreaLoaded,pathAreaMaps} from './assets/worldPaths';
import {findCaboose,findCarriage,setTrainCruiseSpeed,setTrainSpeed} from './simulation/nativeTrain';
import {VEHICLE_AIR_RESISTANCE_MULT,cullAirResistance} from './simulation/nativeAirResistance';
import {PED_ORIGIN_HEIGHT,SWIM,swimJumpoutPose} from './simulation/nativeSwim';
import { coronaLookMask } from './render/cameraLook';
import {MOUSE_ACCEL_MAX,MOUSE_ACCEL_MIN,MOUSE_ACCEL_STEP,mouseYawScale,parseMouseSettings,readMouseSettings,saveMouseSettings} from './input/mouseSettings';
import { NativeDuckMove, playerDuckMove } from './locomotion/nativeDuck';
import { ENEX, EntryExitManager, entryExitPosition, findValidTeleportPoint, type EntryExitTransition } from './world/nativeEntryExits';
import { worldLevelAt } from './assets/worldZones';
import {IOS_MTBIKER_BIKE,IosMissionCarDensity,IosMtbikerBike,iosAttachSavedWeapon,iosCutsceneSkipBlocked,iosForcedCarZoom,iosWaterExtinguishMultiplier} from './engine/iosMissionHacks';
import {stepGroupButtonHold} from './simulation/groupFormation';
import {mountDeveloperMenu} from './ui/developerMenu';

const app = document.querySelector<HTMLElement>('#app')!;
const canvas = document.createElement('canvas'); canvas.className = 'world'; canvas.tabIndex = 0; canvas.setAttribute('aria-label', 'San Andreas game world'); app.append(canvas);
const gameMenu = document.querySelector<HTMLElement>('#game-menu')!;
if (import.meta.env.DEV) mountDeveloperMenu(gameMenu);
const focusedMenuControl = document.activeElement;
const hud = new Hud(app, canvas, gameMenu); hud.setMenu(true);
const vitalStats = new VitalStats(hud.element);
if (focusedMenuControl instanceof HTMLElement && gameMenu.contains(focusedMenuControl)) {
  focusedMenuControl.focus({ preventScroll: true });
}
// Android's browser offers to install the game; on a touch screen the menu takes the offer (TouchControls.offerInstall).
if(wantsTouchControls())offerInstall(hud.button('install'));
// What the game keeps on the device, and a way to clear it, under the Controls page's settings (ui/storagePanel.ts).
{const storage=storagePanel(navigator.storage,typeof caches==='undefined'?undefined:caches);hud.element.querySelector('.controls-panel')!.append(storage.element);hud.button('controls').addEventListener('click',()=>void storage.refresh());}
let cleanup = () => {};
class StartupModuleError extends Error {}

async function boot() {
  const parameters = new URLSearchParams(location.search);
  const sceneToken = import.meta.env.DEV ? parameters.get('sceneTest') : null;
  const characterToken = import.meta.env.DEV ? parameters.get('characterTest') : null;
  // The included static world is playable without selecting local files.
  const walkDemo = !sceneToken;
  // Simulation fixtures can opt into the single-click sandbox and its
  // automatic saves. Ordinary local sessions use the public slot menu.
  const directPlay=import.meta.env.DEV&&(parameters.has('direct-play')||
    import.meta.env.VITE_DIRECT_PLAY==='1'&&!parameters.has('campaign'));
  const campaign=walkDemo&&!directPlay;
  hud.menu.toggleAttribute('data-title',campaign);
  const title=campaign&&import.meta.env.MENU_ART ? mobileTitle(hud.menu,()=>hud.closeTitlePage()) : undefined;
  // Keep development workshops accessible without changing the title layout.
  const workshop=hud.element.querySelector('.menu-workshop');
  if(campaign&&workshop)hud.element.querySelector('.controls-panel')!.append(workshop);
  // The start package (about 11 MB) is what the play button waits on: request it, and the archive identity it is
  // installed under, before the physics WASM and the rest of boot, rather than after them. Failures surface where
  // the package is installed, below.
  /** `useEarly`: the first attempt reads the response index.html started (a retry from the menu fetches afresh). */
  // The start package's download as it goes, in the menu: on a phone's connection it is most of the wait.
  const startDownload={received:0,total:undefined as number|undefined,done:false,shownAt:0,cancelled:false};
  const early=(window as {__startScenePack?:{url:string}&import('./assets/scenePack').PreloadedScenePack}).__startScenePack;
  const showStartDownload=(force=false)=>{
   const now=performance.now();if(startDownload.cancelled||startDownload.done||!force&&now-startDownload.shownAt<100)return;startDownload.shownAt=now;
   const mb=(n:number)=>(n/1048576).toFixed(1),{received,total}=startDownload;
   hud.menuMessage(`Downloading ${WORLD_START.name}…${received?` ${total?`${mb(received)} of ${mb(total)}`:mb(received)} MB.`:''}`);
  };
  let savingTerrain:Promise<void>|undefined;
  const readStartPack=(useEarly:boolean)=>import('./assets/scenePack').then(({readScenePack})=>{
      const url=new URL(`${import.meta.env.BASE_URL}play/${WORLD_START.file}`,location.href).href;
      // A download that fails (a dropped connection, a busy server) is tried twice more, after 1 and 3 s, before the
      // menu reports it: the first attempt reads the response index.html started, the others fetch afresh.
      const progress=(received:number,total:number|undefined)=>{startDownload.received=received;startDownload.total=total;showStartDownload();};
      const writer=initialSceneWriter(import.meta.env.PROD,navigator);
      const keep=writer?(url:string,response:Response)=>savingTerrain=writer(url,response).catch(()=>{}):undefined;
      const attempt=(tries:number):ReturnType<typeof readScenePack>=>readScenePack(url,useEarly&&tries===0&&early?.url===url?early:undefined,progress,keep)
        .catch(async error=>{
          if(startDownload.cancelled||tries>=2)throw error;
          await new Promise(resolve=>setTimeout(resolve,1000*3**tries));
          if(startDownload.cancelled)throw error;
          return attempt(tries+1);
        });
      startDownload.done=false;
      return attempt(0).finally(()=>{startDownload.done=true;});
    });
  const startScene=walkDemo?{pack:readStartPack(true),identity:undefined as string|undefined}:undefined;
  const loadSceneInstallers = () => Promise.all([import('./simulation/nativeScene'), import('./simulation/importedSpawn')]);
  // Download the small installation modules while the bundled terrain is still arriving.
  const sceneInstallers = walkDemo ? loadSceneInstallers() : undefined;
  const bundledCharacter = walkDemo && !characterToken ? import('./assets/localPlayerCharacter') : undefined;
  void sceneInstallers?.catch(() => {});
  void bundledCharacter?.catch(() => {});
  // The full world needs the street population at scene install. Fetch the
  // module alongside terrain so this adds no round trip to that install.
  const streetPopulation = walkDemo ? import('./simulation/WorldPedestrians') : undefined;
  void streetPopulation?.catch(() => {});
  // The package can be played on its own. A manifest that arrives before the package lets the first streamed window
  // reuse its colliders and models by installing both under the archive's identity.
  if(startScene)void preloadWorldManifest(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href)).then(manifest=>{
    if(typeof manifest?.archive?.sha256==='string')startScene.identity=`static-world:${manifest.archive.sha256}`;
  }).catch(()=>undefined);
  startScene?.pack.catch(()=>{});
  /** Settles once the start package has arrived (or failed): the boot's own archive readers wait for it, so they no
   * longer share the connection with the download the play button waits on. */
  const afterStartPackage:Promise<void>=startScene?startScene.pack.then(()=>{},()=>{}):Promise.resolve();
  // The large terrain download is independent of the window load event. Let it
  // settle before the offline shell begins downloading its cache entries.
  // Avoid claiming the page before the first cache entry is readable.
  // Only registration waits for storage. Playing and streaming can start immediately.
  void afterStartPackage.then(() => savingTerrain).then(() => {
    if(!startDownload.cancelled)registerShell(navigator, window, import.meta.env.PROD, import.meta.env.BASE_URL);
  });
  /** Settles once the first scene is installed (or has failed) and the menu's button is up: what play needs only after
   * the button (the radar's map, the streamed scripts) waits for it, rather than sharing a phone's connection with what
   * the button waits on (the start package, then the footstep banks). */
  let menuSettled=()=>{};const afterMenuReady=new Promise<void>(resolve=>{menuSettled=resolve;});
  // The world's chunks are kept in Cache Storage across sessions; ask that the browser not evict them under pressure.
  void navigator.storage?.persist?.().catch(()=>false);
  // Show the menu immediately, while the renderer and WASM load independently.
  const [{ Simulation }, { GameRenderer }, RAPIER, {sampleNativeGroundLighting,sampleNativeGroundHit,nativeGroundSurface}, {findGroundZForCoord,resolveDeferredScriptGround}] = await Promise.all([
    import('./simulation/Simulation'),
    import('./render/Renderer'),
    import('@dimforge/rapier3d-compat').then(async ({ default: rapier }) => {
      await rapier.init();
      return rapier;
    }),
    import('./simulation/nativeContactLighting'),
    import('./simulation/fixedGround'),
  ]).catch(cause=>{
    startDownload.cancelled=true;
    early?.controller.abort();
    throw new StartupModuleError('Game code could not load.',{cause});
  });
  // A removed body or collider answers as a tombstone instead of trapping Rapier for the rest of the session.
  installRapierTombstones(RAPIER);
  installRapierUnfilteredQueries(RAPIER);
  const navigation=walkDemo?new NativeMap(hud.element,afterMenuReady,directPlay):undefined;
  const importedMode = true;
  const sim = new Simulation();
  const cityLos=cityNoiseProbe(sim.world,RAPIER);
  const flightInstruments=document.createElement('div');flightInstruments.className='flight-instruments';flightInstruments.hidden=true;hud.element.append(flightInstruments);
  let worldCar:ScriptCar|undefined;
  /** CCam::Process_FollowCar_SA's trailer blend (iOS 0x1009326b0). */
  let towCameraBlend=0;
  /** The player riding a vehicle as a passenger (WARP_CHAR_INTO_CAR_AS_PASSENGER): the vehicle and its seat (1 front right,
   * 2 rear left, 3 rear right). The car goes on under its own driver, AI or recording. */
  type PassengerVehicle=ScriptCar|WorldPlane|import('./simulation/WorldBike').WorldBike;
  let playerPassenger:{car:PassengerVehicle;seat:1|2|3}|undefined;
  const playerAircraft=()=>fleet?.occupiedPlane??(playerPassenger?.car instanceof WorldPlane?playerPassenger.car:undefined);
  const passengerSeatLocal=(car:PassengerVehicle,seat:1|2|3)=>isScriptCar(car)?carEntry.passengerSeat(car,seat):isScriptBike(car)?car.backSeat()
   :nativeSeatPosition({front:modelDummy(car.assets.model.frames,'ped_frontseat'),back:modelDummy(car.assets.model.frames,'ped_backseat')},seat-1);
  const scriptPassengerOccupies=(car:unknown,seat:number)=>{
   const handle=mission?.vehicles.handleOf(car);
   return handle!==undefined&&mission?.peds.seatTaken(handle,seat)===true;
  };
  const passengerSeatTaken=(car:unknown,seat:number)=>{
   if(playerPassenger&&playerPassenger.car===car&&playerPassenger.seat===seat+1)return true;
   if(isScriptCar(car))return carEntry.passengerSeatTaken(car,seat+1);
   return isScriptBike(car)&&!!car.pillion||scriptPassengerOccupies(car,seat);
  };
  const availablePassengerSeat=(car:unknown,requested:number,count:number,from?:{x:number;z:number})=>{
   if(requested>=0)return requested<count&&!passengerSeatTaken(car,requested)?requested:undefined;
   if(from&&isScriptCar(car))return carEntry.nearestPassengerSeat(car,from,seat=>!passengerSeatTaken(car,seat));
   for(let seat=0;seat<count;seat++)if(!passengerSeatTaken(car,seat))return seat;
   return undefined;
  };
  const warpPlayerPassenger=(car:unknown,seat:number)=>{
   if(!(isScriptCar(car)||isScriptBike(car)||car instanceof WorldPlane)||car.disposed)return false;
   if(worldCar?.occupied||fleet?.occupied||fleet?.occupiedBike||fleet?.occupiedBoat||fleet?.occupiedPlane||playerPassenger)return false;
   const chosen=(seat>=0&&seat<=2?seat+1:1) as 1|2|3;
   if(!isScriptCar(car)&&chosen>car.maximumPassengers)return false;
   carEntry.cancel();car.setPlayerInAsPassenger(chosen);playerPassenger={car,seat:chosen};return true;
  };
  /** The exit button was pressed in a passenger seat: he gets out once the car is slow enough. */
  let passengerExitPending=false;
  /** CPed::m_pAttachedTo for the player (ATTACH_CHAR_TO_CAR): the vehicle, the offset in its axes (native), the side
   * he faces (m_fTurretAngleA: 0 ahead, 1 left, 2 behind, 3 right), the turn allowed either side of it (radians), and
   * the weapon and ammo he had before (m_nSavedWeapon, m_nTurretAmmo). */
  let playerAttached:{car?:unknown;object?:number;offset:{x:number;y:number;z:number};side:number;limit:number;savedWeapon?:number;savedAmmo?:number}|undefined;
  /** SET_HEADING_FOR_ATTACHED_PLAYER's two globals (iOS 0x10079d20c and 0x10079d210): the first-person weapon camera's
   * horizontal angle to swing to, held here as the heading it gives the player (Beta + π/2, which render.yaw is), and
   * the turn a frame, both radians. The turn is spent once the camera is there. */
  let attachedHeadingSwing:{yaw:number;step:number}|undefined;
  /** CCam's bump (DoCamBump): its two angles and when it began (game ms). */
  let cameraBump:{horizontal:number;vertical:number;startMs:number}|undefined;
  /** Where the thing the player hangs from is and how it is turned, renderer axes: a vehicle's body, or a script
   * object's drawn group (its record while the model loads). */
  const attachedFrame=(a:NonNullable<typeof playerAttached>):{t:{x:number;y:number;z:number};q:Quaternion}|undefined=>{
    if(a.object!==undefined){
     const objects=mission?.runtime.game.objects;if(!objects?.exists(a.object))return undefined;
     const group=scriptObjectViews?.groupFor(a.object);
     if(group){group.updateWorldMatrix(true,false);const t=group.getWorldPosition(new Vector3()),q=group.getWorldQuaternion(new Quaternion());return {t,q};}
     const o=objects.at(a.object);return {t:{x:o.position.x,y:o.position.z,z:-o.position.y},q:new Quaternion().setFromAxisAngle(new Vector3(0,1,0),o.heading)};
    }
    const body=attachedBody(a.car);if(!body||!body.isValid())return undefined;
    const r=body.rotation();return {t:body.translation(),q:new Quaternion(r.x,r.y,r.z,r.w)};
  };
  // A raw SCM quaternion basis lasts until the next physical pass; the body itself requires a rigid pose.
  let scriptQuaternionMatrices:WeakMap<object,{basis:NativeVehicleBasis;rotation:{x:number;y:number;z:number;w:number}}>|undefined;
  const attachedBody=(car:unknown)=>{const c=car as {car?:{body?:import('@dimforge/rapier3d-compat').RigidBody};body?:import('@dimforge/rapier3d-compat').RigidBody;disposed?:boolean};return c.disposed?undefined:c.car?.body??c.body;};
  const vehicleScreenCenter=new Vector3(),vehicleScreenRotation=new Quaternion();
  const objectScreenCenter=new Vector3();
  const pedOriginOnScreen=(center:{x:number;y:number;z:number})=>!populationOutsideView(render.camera,center,PED_BOUND_RADIUS);
  const scriptQuaternionBasisOf=(car:unknown)=>{
   if(!car)return undefined;const raw=scriptQuaternionMatrices?.get(car as object);if(!raw)return undefined;
   const body=attachedBody(car);if(!body)return undefined;
   const q=body.rotation(),r=raw.rotation;if(q.x!==r.x||q.y!==r.y||q.z!==r.z||q.w!==r.w)return undefined;
   return {right:{...raw.basis.right},forward:{...raw.basis.forward},up:{...raw.basis.up}};
  };
  /** PositionAttachedPed for the player: his matrix is the vehicle's with the offset carried in its axes, turned to
   * where he aims (the camera's heading in sniper mode) within the limit about the side he faces; he takes the
   * vehicle's speed and stands. The side turns the entity's heading as iOS 0x10032c59c does: 1 by +π/2 (left), 2 by π,
   * 3 by −π/2 (right) — WUZI5 sets CJ on a car's left flank (x −1.4) with side 1 and a 90° limit to shoot outward. */
  const pinAttachedPlayer=()=>{
    const a=playerAttached;if(!a)return;
    const frame=attachedFrame(a);if(!frame){detachPlayer();return;}
    const {t,q}=frame;
    const off=new Vector3(a.offset.x,a.offset.z,-a.offset.y).applyQuaternion(q),forward=new Vector3(0,0,-1).applyQuaternion(q);
    const centre={x:t.x+off.x,y:t.y+off.y,z:t.z+off.z};
    const base=Math.atan2(forward.x,forward.z)+a.side*Math.PI/2;
    let heading=render.yaw+Math.PI;
    if(a.limit<Math.PI){let d=Math.atan2(Math.sin(heading-base),Math.cos(heading-base));d=Math.max(-a.limit,Math.min(a.limit,d));heading=base+d;}
    const feet={x:centre.x,y:centre.y-1,z:centre.z};
    sim.placePlayerFeet(feet.x,feet.y,feet.z);sim.player.heading=heading;sim.player.speed=0;sim.player.verticalSpeed=0;sim.player.grounded=true;sim.player.jumpMomentum={x:0,z:0};
  };
  /** CPed::DettachPedFromEntity for the player: he stands where he was; the weapon given for the ride is emptied and the
   * one he had before comes back with its ammo; his collision returns. */
  const detachPlayer=()=>{
    const a=playerAttached;if(!a)return;playerAttached=undefined;
    sim.playerCollider.setEnabled(true);
    if(a.savedWeapon!==undefined&&sim.player.health>0){
     const inv=weapons.inventory;inv.setTotalAmmo(inv.selected,0);
     // The saved weapon is given back (GiveWeapon): one he no longer holds, as heist5's minigun, takes its slot from
     // whatever else is in it.
     if(!inv.owned.has(a.savedWeapon))inv.give(a.savedWeapon,0,false);
     inv.select(a.savedWeapon);inv.setTotalAmmo(a.savedWeapon,a.savedAmmo??0);void weaponView.equip(inv.selected);
    }
  };
  /** CPed::AttachPedToEntity's m_nSavedWeapon and m_nTurretAmmo: kept from an attachment still in place, else the
   * weapon in hand and its ammo (the minigun with 400 in heist5 on iOS). */
  const attachSavedWeapon=(previous:typeof playerAttached)=>{
    if(previous?.savedWeapon!==undefined)return {weapon:previous.savedWeapon,ammo:previous.savedAmmo};
    const inv=weapons.inventory,a=inv.ammo.get(inv.selected);
    return iosAttachSavedWeapon(mission?.runtime.headName,inv.selected,(a?.clip??0)+(a?.reserve??0));
  };
  const boneScratch=new Matrix4();
  /** The passenger steps out on his own side: his seat's point carried out past the body, set down on the ground. */
  /** CWorld::ClearExcitingStuffFromArea (0x56A0D0) in browser space: deletable peds (police crews too) and vehicles
   * (police helicopters with them) within `radius`, fires, temporary pickups and optional projectile cleanup. */
  const clearExcitingStuff=(at:{x:number;y:number;z:number},radius:number,removeProjectilesAndShadows=true)=>{
   pedestrians?.clearPedsInArea({x:at.x,z:at.z},radius);
   fleet?.clearCarsInArea({x:at.x,z:at.z},radius);
   // The fleet's pass already took the police helicopters (they are planes nobody rides): the police let go of them.
   police?.dropLostHelis();
   weapons.fires.extinguishPoint({x:at.x,y:-at.z,z:at.y},radius);
   // CWorld::ExtinguishAllCarFiresInArea: CVehicle::ExtinguishCarFire lifts every car but a wreck within the sphere to 300 health.
   for(const car of fleet?.cars??[])if(!car.wrecked){const p=car.car.body.translation();if(Math.hypot(p.x-at.x,p.y-at.y,p.z-at.z)<=radius&&car.health<=CAR_EXTINGUISHED_HEALTH)car.health=CAR_EXTINGUISHED_HEALTH;}
   if(removeProjectilesAndShadows)weapons.removeAllProjectiles();
   mission?.runtime.game.pickups.removeUnnecessary({x:at.x,y:-at.z,z:at.y},radius);
   // CPickups::RemoveUnnecessaryPickups: dropped weapons and cash in the sphere.
   drops.removeInSphere(at,radius);moneyDrops.removeInSphere(at,radius);pickups.removeUnnecessary(at,radius);
  };
  /** Sets the player out of his passenger seat; with `needRoom`, only where IsRoomForPedToLeaveCar finds a standing
   * capsule's room at his side of the car, else the other side, and false (still seated) when neither has it. */
  const leavePassengerSeat=(inPlace=false,needRoom=false,jump=false)=>{
   const ride=playerPassenger;if(!ride)return true;
   // A car deleted under him (CVehicle's destructor flags its passengers, and CPed::FlagToDestroyWhenNextProcessed
   // clears the player's vehicle and leaves him where he sat): he drops from where the car was.
   if(inPlace||ride.car.disposed){
    const at=sim.player.position,hit=sim.world.castRay(new RAPIER.Ray({x:at.x,y:at.y+2,z:at.z},{x:0,y:-1,z:0}),8,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
    playerPassenger=undefined;ride.car.setPlayerOutAsPassenger({x:at.x,y:hit?at.y+2-hit.timeOfImpact+.03:at.y,z:at.z});return true;
   }
   if(needRoom&&ride.car instanceof WorldPlane&&!ride.car.grounded){
    if(sim.player.health<=0)return false;
    ride.car.exitAir();playerPassenger=undefined;return true;
   }
   const local=passengerSeatLocal(ride.car,ride.seat),own=ride.seat===2?-1:1;
   const bounds=ride.car.assets.collision.bounds,half=Math.max(Math.abs(bounds.min[0]),Math.abs(bounds.max[0]))+.6;
   const spot=(side:number)=>{
    const w=ride.car.worldPoint({x:side*half,y:local?.y??0,z:local?.z??0}),top=w.y+2;
    const hit=sim.world.castRay(new RAPIER.Ray({x:w.x,y:top,z:w.z},{x:0,y:-1,z:0}),6,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
    const floor=hit?top-hit.timeOfImpact+.03:undefined,doorFoot=w.y-.5;
    const y=jump?Math.max(doorFoot,floor??doorFoot):floor??doorFoot;
    const at={x:w.x,y,z:w.z};
    // Ground found at the seat's height or above is the top of whatever stands there (a wall, another car).
    const room=at.y<w.y-.2&&!sim.world.intersectionWithShape({x:at.x,y:at.y+.95,z:at.z},{x:0,y:0,z:0,w:1},new RAPIER.Capsule(.55,.3),RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,sim.playerCollider,ride.car.car.body);
    return {at,room,airborne:floor===undefined||y>floor};
   };
   const first={...spot(own),side:own},out=!needRoom||first.room?first:(o=>o.room?o:undefined)({...spot(-own),side:-own});
   if(!out)return false;
   const v=ride.car.car.body.linvel();
   playerPassenger=undefined;ride.car.setPlayerOutAsPassenger(out.at,ride.car.heading());
   if(jump){
    // CTaskSimpleCarJumpOut from a passenger seat: out of the moving car with its speed, the car ignored until he is
    // clear of it, rolling on CAR_rollout_LHS or _RHS for the door's side, then up from the front.
    if(out.airborne){
     sim.inheritVehicleExitVelocity(v);
     sim.collisionPush={x:0,z:0};
    }else{
     sim.player.grounded=false;
     sim.player.verticalSpeed=v.y;
     sim.exitCarriesSpeed=true;
     sim.collisionPush={x:v.x,z:v.z};
    }
    sim.ignoreVehicleOnExit(ride.car.car.body);
    const view=render.nativeCharacter,clip=out.side>0?'car_rollout_rhs':'car_rollout_lhs';
    if(view?.hasReaction(clip)){const fall=view.reactionDuration(clip)??1,getUp=playerFall(view,clip);sim.knockdown=fall+getUp;sim.knockdownLie=0;sim.knockdownGetUp=playerGetUp=getUp;view.playReaction(clip,fall);}
   }
   return true;
  };
  let scriptObjectViews:ScriptObjectViews|undefined;
  let ropeViews:NativeRopes|undefined;
  /** CCutsceneMgr for the cutscenes the browser has (public/play/cuts), made with the scene's objects. */
  let cutscenes:CutscenePlayer|undefined,cutsceneFixedCamera:typeof render.fixedCamera;
  /** m_PrevExtraColour and m_PrevExtraColourOn: the extra colour a cutscene's load found, which its clear puts back. */
  let cutscenePreviousExtraColour:{on:boolean;colour:number}|undefined;
  /** How many map objects the running cutscene's remove lines hid, for the dev hook. */
  let cutsceneHiddenObjects=0;
  /** The cutscene's offset and the area visible as it loaded: the scene it waits for and the terrain follows. */
  let cutsceneFocus:{x:number;y:number;z:number;area:number}|undefined;
  /** From a cutscene's clear until the scene window holds the player again (or the time given runs out), he is held. */
  let cutsceneHoldUntil=0;
  /** The window a cutscene's own replaced (the area it was), which its clear asks for again round the player. */
  let cutsceneReturn:{area:number}|undefined;
  let scriptFixedCamera:typeof render.fixedCamera,stuntCamera:typeof render.fixedCamera;
  let scriptGeneratorCount=0;
  let scriptStuntJumpCount=0;
  let scriptSetPieceCount=0;
  let scriptFiresBurning=0;
  let lastPlantFrame=-1,lastFogFrame=0,lastJetPackFrame=-1;
  /** CTaskSimpleSwim::ProcessEffects, once a game frame. The wake and stroke splashes come while sprinting (a hand or
   * foot within 0.05 of the ped's origin height splashes), one dive splash as a dive starts; the particles sit 0.4
   * ahead of the ped at the water height. */
  let swimDiveSplashed=false;const swimBone=new Vector3();
  const swimEffects=()=>{
   const p=sim.player;
   if(!p.swimming||p.health<=0||p.swimState!==SWIM.diveUnderwater)swimDiveSplashed=false;
   if(!p.swimming||p.health<=0)return;
   const fx=Math.sin(p.heading),fy=-Math.cos(p.heading),originY=p.position.y+PED_ORIGIN_HEIGHT;
   const water=render.lighting.water.levels?.level(p.position.x,-p.position.z,p.position.y)??originY;
   const at:[number,number,number]=[p.position.x+fx*.4,-p.position.z+fy*.4,water];
   if(p.swimState===SWIM.sprint||p.swimState===SWIM.sprinting){
    let degrees=Math.atan2(fx,-fy)*180/Math.PI;while(degrees>=180)degrees-=360;while(degrees<-180)degrees+=360;
    worldFx.effects?.swimWake(at,degrees+180);sound.nativeEngine?.swimWake();
    if(p.swimState===SWIM.sprinting)for(const bone of [24,34,53,43]){
     const b=render.nativeCharacter?.bonePosition(bone,swimBone);
     if(b&&Math.abs(b.y-originY)<.05){worldFx.effects?.swimStroke([b.x,-b.z,b.y]);sound.nativeEngine?.swimSplash(false);}
    }
   }else if(p.swimState===SWIM.diveUnderwater&&!swimDiveSplashed){swimDiveSplashed=true;worldFx.effects?.waterSplash(at,'big');sound.nativeEngine?.swimSplash(true);}
  };
  /** gbLARiots, which SET_LA_RIOTS sets: with the riot cheat, the lights flash and cars go on green (LaRiotsActiveHere). */
  let laRiots=false;
  const riotsHere=()=>{const p=sim.player.position;return laRiotsActiveHere({x:p.x,y:-p.z,z:p.y},CHEATS.isActive('riot'),laRiots);};
  setLaRiotsHere(riotsHere);
  /** The pause or menu was open since the script last ran: CPad::JustOutOfFrontEnd. */
  let padsAfterPause=false;
  /** The script's pickups in the browser's world, by the handle the script holds them with. */
  const scriptPickupIds=new Map<number,string>();
  let scriptPickupRevision:number|undefined;
  let scriptPickupModels:{byId:Map<number,import('./assets/ide').IdeAssociation>;byName:Map<string,import('./assets/ide').IdeAssociation>}|undefined;
  /** The models IDE flag 0x800 marks a garage door (CBaseModelInfo::IsGarageDoor), lower case. */
  let garageDoorModels:ReadonlySet<string>|undefined;
  let traffic:WorldTraffic|undefined;
  let police:WorldPolice|undefined;
  /** CCarCtrl's emergency services: ambulances and their medics answering the dead. */
  let emergency:import('./simulation/WorldEmergency').WorldEmergency|undefined;
  let driveby:import('./simulation/GangDriveBy').GangDriveBy|undefined;
  const scriptRiderKillInfo=(rider:ScriptRider)=>{
   const m=mission,handle=m?.peds.handleOf(rider);
   const modelId=handle===undefined?-1:m?.runtime.world?.pedModelId?.(handle)??-1;
   return {id:handle??-1,...pedTypeInfo(rider),modelId:modelId>=0?modelId:typeof rider.model==='number'?rider.model:pedestrians?.modelIdByName(rider.model),
    chrisCriminal:handle!==undefined&&m?.isChrisCriminal(handle)};
  };
  /** Mission riders retain their ped identity and group while their enabled pedestrian body is absent. */
  const scriptRiderKilled=(target:SeatedTarget<SeatedVehicle>|AttachedTarget,creator?:ShotCreator)=>{
   const rider=asRider(target.rider);if(!rider)return;
   if(target.kind==='attached')playScriptRiderDeath(rider,gameTimeMs,(file,name)=>pedestrians?.scriptAnimation(file,name)??Promise.resolve(undefined));
   else prepareScriptRiderDeath(rider);
   pedestrians?.onKill?.({...scriptRiderKillInfo(rider),recruit:!!target.crew,byPlayer:creator==='ped',byPlayerVehicle:creator==='vehicle'});
  };
  const npcInPlayerGroup=(source:(Acquainted&{follow?:boolean})|undefined)=>{
   if(!source)return false;
   const m=mission,handle=m?.peds.handleOf(source);return handle!==undefined&&m?[...m.groups.values()].some(g=>g.isMember(1)&&g.isMember(handle)):!!source.follow;
  };
  /** What a script's drive-by rider fires at and through: the player, the cars, the peds, and where its target is. */
  const scriptDriveByWorld:ScriptDriveByWorld={sim,cars:()=>fleet?.cars??[],random:()=>Math.random(),
   entityTarget:target=>{
    const state=mission?.driveByTarget(target);if(!state)return state;
    const {position,health,vehicle,targetIsPlayer}=state;
    // PC 0x73B380 tests the base type of the occupied or attached vehicle.
    const bike=isScriptBike(vehicle)&&vehicle.isBike;
    const playerVelocity=targetIsPlayer&&vehicle?attachedBody(vehicle)?.linvel():undefined;
    const targetSpeed=targetIsPlayer?(playerVelocity?Math.hypot(playerVelocity.x,playerVelocity.y,playerVelocity.z):sim.player.speed)/50:undefined;
    return {position,health,targetSpeed,rayRangeMultiplier:vehicle&&!bike?3:1};
   },
   pedShotPosition:handle=>{
    const entity=mission?.pedByHandle(handle),rider=asRider(entity);
    if(rider){
      return occupants.boneOf(scriptRiderPoseKey(rider),3);
    }
    const view=entity==='player'?render.nativeCharacter:onFoot(entity)?.view;
    return view?.hasHitSpheres?view.bonePosition(3):undefined;
   },
   riderPosition:shooter=>{
    const rider=asRider(shooter),at=rider&&seatedPedMatrix(rider.car,rider.seat)?.position;
    return at&&{x:at.x,y:at.z,z:-at.y};
   },
   pillionFirePose:shooter=>{
    const rider=asRider(shooter),bike:unknown=rider?.car;
    if(!rider||rider.offset||rider.seat==='driver'||!isScriptBike(bike)||bike.quad)return;
    const pose=occupants.bonePoseOf(scriptRiderPoseKey(rider),24);
    if(!pose||!isPillionDriveByClip(pose.clip))return;
    const {boundsMin,boundsMax}=bike.nativeBody;
    return {...pose,clip:pose.clip,boundsMin,boundsMax};
   },
   carFirePose:(shooter,clip)=>{
    const rider=asRider(shooter);
    if(!rider||rider.offset||!isScriptCar(rider.car))return;
    const pose=occupants.bonePoseOf(scriptRiderPoseKey(rider),24);
    if(pose?.clip!==clip)return;
    const {boundsMin,boundsMax}=rider.car.nativeBody;
    return {matrix:pose.matrix,boundsMin,boundsMax};
   },
   buildingSightClear:(from,to)=>{
    const direction=new Vector3(to.x-from.x,to.y-from.y,to.z-from.z),length=direction.length();
    return !length||!bulletLine(sim.world,from,direction.divideScalar(length),length,{
     filter:collider=>{
      const body=collider.parent(),kind=importedScene?.sources.get(collider.handle)?.entityKind;
      return (!body||body.isFixed())&&kind!=='object'&&kind!=='dummy';
     },
     isShootThrough:hit=>worldFx.isSeeThrough(hit),
    });
   },
   canDamagePlayer:(source,weapon)=>npcPedCanDamagePlayer(source,weapon,{sameGroup:npcInPlayerGroup(source)}),
   friendlyWithPlayer:source=>!!source&&!!pedestrians?.friendlyWithPlayer(source),
   hitPed:(collider,damage,weapon,direction,end,piece,shooter)=>!!pedestrians?.npcBulletHit(collider,damage,weapon,direction,end,piece,shooter),
   bulletLine:(from,direction,range,body)=>weapons.npcBulletLine(from,direction,range,body),
   prepareBulletImpact:(...args)=>weapons.prepareNpcBulletImpact(...args),
   // Direct skinned contact precedes any transfer from a vehicle to a seated occupant.
   seatedShot:(from,direction,range,own,hitBody,first)=>{
    const direct=weapons.directRiderHit(from,direction,first?.distance??range,own,undefined,first?.shooter);
    // CheckForShootingVehicleOccupant also reaches CJ: his physical collider is disabled while he rides.
    const vehicle=playerPassenger?.car??(worldCar?.occupied?worldCar:undefined)??fleet?.occupied??fleet?.occupiedBike??fleet?.occupiedBoat??fleet?.occupiedPlane;
    const body=vehicle&&attachedBody(vehicle),canBeShot=sim.player.health>0&&mission?.playerCanBeShotInVehicle!==false;
    const playerDirect=body&&isScriptBike(vehicle)&&vehicle.isBike?playerBikeHit({body,canBeShot,spheres:()=>render.nativeCharacter?.hitSpheres()??[]},from,direction,first?.distance??range,own):undefined;
    // Animated ped collision is part of the world trace. Only if no direct ped wins may a vehicle hit transfer.
    const seated=direct??(!playerDirect&&!first?.tyre?weapons.seatedHit(from,direction,range,hitBody,own):undefined);
    const head=!direct&&!playerDirect&&body&&(hitBody as {handle?:number}|undefined)?.handle===body.handle&&render.nativeCharacter?.headPosition();
    const playerHit=playerDirect??(!first?.tyre&&head&&body?playerSeatHeadHit({body,head,canBeShot},from,direction,range,hitBody,own):undefined);
    if(playerHit&&(!seated||playerHit.t<seated.t)){
     const piece=playerDirect?.piece??9,point=new Vector3(from.x,from.y,from.z).addScaledVector(direction,playerHit.t);
     const normal=playerDirect?.normal??(head?point.clone().sub(new Vector3(head.x,head.y+OCCUPANT_HEAD_LIFT,head.z)).normalize():undefined);
     if(!normal)return undefined;
     return {t:playerHit.t,direct:!!playerDirect,victim:sim.player,hit:(damage,weapon)=>weapons.hitNpcSeatedBullet('player',{point,normal,direction,piece},weapon,()=>{
      const shooter=first?.shooter,wasAlive=sim.player.health>0;
      const accepted=first?.playerHit?first.playerHit(damage,weapon,piece):scriptDriveByWorld.canDamagePlayer?.(first?.shooter,weapon)!==false&&sim.damagePlayer(damage,false,{weapon,from:{x:from.x,z:from.z},piece,friendly:scriptDriveByWorld.friendlyWithPlayer?.(first?.shooter)});
      if(accepted&&wasAlive&&shooter)recordSeatedDamageWitnesses(vehicle,weapon,piece,shooter,playerPassenger?playerPassenger.seat-1:'driver');
      return accepted?(sim.player.health<=0?'killed':'hit'):undefined;
     })};
    }
    if(!seated)return undefined;
    const target=seated.target,piece='piece' in seated?seated.piece:9,point=new Vector3(from.x,from.y,from.z).addScaledVector(direction,seated.t);
    // Native ambient crews have no script rider object; keep a stable per-seat contact identity for repeated rays.
    const victim=target.kind==='attached'?target.rider:target.rider??`${target.kind}:${target.car.car.body.handle}:${target.seat}`;
    // The native same-type gate precedes impact audio and GenerateDamageEvent. Keep the recognized contact so
    // the excluded pedestrian does not turn the round back into a hit on his vehicle or someone behind him.
    if(first?.shooter&&sameNonCivilianPedType({pedType:target.pedType},first.shooter))return {t:seated.t,direct:!!direct,victim,hit:()=>undefined};
    const normal='normal' in seated?seated.normal:point.clone().sub(new Vector3().copy(seatedHeadPoint(seated.target)).add(new Vector3(0,OCCUPANT_HEAD_LIFT,0))).normalize();
    return {t:seated.t,direct:!!direct,victim,hit:(damage,weapon)=>weapons.hitNpcSeatedBullet(target,{point,normal,direction,piece},weapon,()=>{
     const shooter=first?.shooter,source=shooter?.damageSource??shooter;
     const sameGroup=!!target.rider&&!!shooter&&(!!shooter.follow&&!!target.crew||!!source&&!!pedestrians?.sameScriptGroup?.(source,target.rider as object));
     if(sameGroup){const health=target.kind==='script'||target.kind==='attached'?(target.rider as ScriptRider).health:(target.rider as {keep?:{health?:number}}).keep?.health??100;if(health>0&&weapon!==51)return undefined;}
     const forceDeath=piece===9&&!target.noCriticalHits&&isInstantHitGun(weapon);
     if(target.kind==='script'||target.kind==='attached'){
      return hitScriptRider(shooter??'remote',target.rider as ScriptRider,damage,weapon,false,()=>scriptRiderKilled(target,'remote'),{forceDeath,piece,source:source&&{ped:source}});
     }
     if(target.kind==='traffic')return hitTrafficDriver(target.car as ScriptCar,damage,weapon,piece,forceDeath,shooter??'remote');
     if(target.kind==='police'||target.kind==='driveby'||target.kind==='emergency')return hitAmbientCrew(target,damage,weapon,piece,forceDeath,shooter??'remote');
     if(target.kind==='motorcyclist')return hitMotorcyclist(target,damage,weapon,piece,forceDeath,shooter??'remote');
     return hitStreetPassenger(target,damage,weapon,piece,forceDeath,shooter??'remote');
    })};
   },
   onShot:(from,to,weapon,hit)=>{weapons.npcShot(from,to,weapon,hit);sound.combat('fire',weapon,from,'npc');}};
  /** CTaskAllocatorKillThreatsDriveby (reversed) for CJ's group while he drives: every member riding his car (not
   * driving it) gets CTaskSimpleGangDriveBy on the threat, abort range 60, frequency 90, all directions.
   * CPedGroupIntelligence, unreversed in gta-reversed, follows the iOS executable where it is known:
   * - The threat is the source of the group's current event, held until its drive-by ends: the target dead, or out
   *   past 60 after having come within it. It is not re-picked as others come nearer.
   * - A source in a ped group of its own gives each rider the nearest living member of that group (ComputeClosestPeds,
   *   0x1003a4294).
   * - The tasks are handed out again every 5000 ms.
   * AUTHORED: the events (on iOS, the car shot or rammed, and hated or disliked peds seen, as MISSION.grp answers
   * them; that file is not published) stand as peds attacking CJ, a member or CJ's car (a kill task or a retaliation on
   * them, a gun fired at them, TASK_DESTROY_CAR on the car, a rider's drive-by at them or the car) within 60, the
   * nearest taken, looked for twice a second. A drive-by the script gave a rider is left alone. */
  let groupThreatScan=0;
  const scriptRiderWeaponInfo=(r:ScriptRider)=>weapons.native&&r.weapon?nativeWeaponInfo(weapons.native,r.weapon.type):undefined;
  let groupThreat:{key:string;position:()=>{x:number;y:number;z:number}|undefined;group?:number;cameWithin:boolean;handedAt:number}|undefined;
  const groupThreatDriveBys=(dt:number)=>{
   const leaderCar=worldCar?.occupied?worldCar:fleet?.occupied;
   const clearAll=()=>{groupThreat=undefined;for(const rider of [...scriptRiders,...carEntry.passengers])if(rider.groupDriveBy){rider.driveBy=undefined;rider.groupDriveBy=undefined;}};
   const m=mission;if(!leaderCar||!m||sim.player.health<=0){clearAll();return;}
   if((groupThreatScan-=dt)>0)return;groupThreatScan=.5;
   const group=m.groups?.get?.(0),members=group?group.all().filter((h:number)=>h!==1&&group.isFollower(h)):[];
   const entityOf=(h:number)=>{try{return m.peds.exists(h)?m.peds.entity(h):undefined;}catch{return undefined;}};
   const riders=members.map((h:number)=>asRider(entityOf(h))).filter((r):r is ScriptRider=>!!r&&r.car===leaderCar&&r.seat!=='driver'&&!r.gone&&r.health>0&&scriptRiderWeaponInfo(r)?.fire==='instant');
   // The crew recruited off the street ride along too; one carrying a gun takes part (the drive-by needs one).
   const crew=carEntry.seated&&carEntry.car===leaderCar?carEntry.passengers.filter(p=>{const w=(p.keep as {weapon?:{info?:{type?:number}}}|undefined)?.weapon?.info?.type;return p.follow&&!p.diedInSeat&&w!==undefined&&w>=22&&w<=34;}):[];
   if(!riders.length&&!crew.length){clearAll();return;}
   const memberEntities=new Set(members.map(entityOf).filter(Boolean));
   const isUs=(handle:number)=>handle===1||members.includes(handle);
   const c=leaderCar.car.body.translation(),threats:{key:string;position:()=>{x:number;y:number;z:number}|undefined;group?:number}[]=[];
   // The script group a threat belongs to, other than CJ's.
   const groupOf=(h:number)=>{for(const [handle,g] of m.groups)if(handle!==0&&g.isMember(h))return handle;return undefined;};
   for(const h of m.peds.handles){
    if(isUs(h))continue;const e=entityOf(h);if(!e)continue;
    const rider=asRider(e);
    if(rider){
     const t=rider.driveBy?.target;if(rider.gone||rider.health<=0||rider.car.wrecked||!t)continue;
     const atUs=t.kind==='ped'&&isUs(t.handle)||t.kind==='vehicle'&&(t.handle===1||m.vehicles.exists(t.handle)&&m.vehicles.entity(t.handle)===leaderCar);
     if(atUs)threats.push({key:`ped:${h}`,position:()=>rider.gone||rider.car.wrecked||rider.health<=0?undefined:rider.car.car.body.translation(),group:groupOf(h)});
     continue;
    }
    const p=onFoot(e);if(!p||p.health<=0||p.follow)continue;
    // A kill task or a retaliation on CJ or a member, a gun fired at them (TASK_SHOOT_AT_CHAR, SWEET4's Ballas running
    // in shooting), or TASK_DESTROY_CAR on the car they ride.
    const o=p.order;
    const killing=o?.kind==='killPed'&&(!o.foe||memberEntities.has(o.foe))||p.retaliate>0&&(!p.foe||memberEntities.has(p.foe))||
     (o?.kind==='gunAt'&&o.fire||o?.kind==='goToPointShooting')&&(o.player||!!o.target&&memberEntities.has(o.target))||
     o?.kind==='destroyCar'&&(o.vehicle===1||m.vehicles.exists(o.vehicle)&&m.vehicles.entity(o.vehicle)===leaderCar);
    if(killing)threats.push({key:`ped:${h}`,position:()=>p.health>0&&pedestrians?.hasPed(p)?p.actor.player.position:undefined,group:groupOf(h)});
   }
   for(const p of pedestrians?.attackersOf(memberEntities)??[]){
    threats.push({key:`street:${p.id}`,position:()=>p.health>0&&pedestrians?.hasPed(p)?p.actor.player.position:undefined});
   }
   // The current threat holds until its drive-by is over: dead or gone, or out past 60 after coming within it.
   const distance=(at:{x:number;y:number;z:number})=>Math.hypot(at.x-c.x,at.y-c.y,at.z-c.z);
   if(groupThreat){
    const at=groupThreat.position();
    if(!at)groupThreat=undefined;
    else if(distance(at)<60)groupThreat.cameWithin=true;
    else if(groupThreat.cameWithin)groupThreat=undefined;
   }
   if(!groupThreat){
    let best:typeof threats[number]|undefined,bestD=60;
    for(const t of threats){const at=t.position();if(!at)continue;const d=distance(at);if(d<bestD){bestD=d;best=t;}}
    if(best)groupThreat={key:best.key,position:best.position,group:best.group,cameWithin:true,handedAt:-Infinity};
   }
   const now=gameTimeMs,rehand=!!groupThreat&&now-groupThreat.handedAt>=5000;
   if(groupThreat&&rehand)groupThreat.handedAt=now;
   const q=leaderCar.car.body.rotation(),heading=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.x*q.x+q.y*q.y));
   // A threat in a ped group: each rider is paired with that group's nearest living member to him.
   const threatGroup=groupThreat?.group!==undefined?(m.groups.get(groupThreat.group)?.all()??[]):[];
   const memberTarget=(from:{x:number;y:number;z:number})=>{
    let near:{key:string;position:()=>{x:number;y:number;z:number}|undefined}|undefined,nearD=Infinity;
    for(const h of threatGroup){
     const e=entityOf(h);if(!e)continue;
     const r=asRider(e),p=r?undefined:onFoot(e);
     const position=r?()=>r.gone||r.car.wrecked||r.health<=0?undefined:r.car.car.body.translation():p?()=>p.health>0&&pedestrians?.hasPed(p)?p.actor.player.position:undefined:undefined;
     const at=position?.();if(!at)continue;
     const d=Math.hypot(at.x-from.x,at.y-from.y,at.z-from.z);if(d<nearD){nearD=d;near={key:`ped:${h}`,position:position!};}
    }
    return near;
   };
   for(const rider of [...riders,...crew]){
    if(rider.driveBy&&!rider.groupDriveBy)continue;
    if(!groupThreat){if(rider.groupDriveBy){rider.driveBy=undefined;rider.groupDriveBy=undefined;}continue;}
    const target=threatGroup.length?memberTarget(c)??groupThreat:groupThreat;
    if(rider.groupDriveBy===target.key&&!rehand)continue;
    const at=target.position();if(!at)continue;
    const rightSide=(at.x-c.x)*Math.cos(heading)+(at.z-c.z)*-Math.sin(heading)>0;
    rider.driveBy=newScriptDriveBy({kind:'live',position:target.position},60,90,rightSide);rider.groupDriveBy=target.key;
   }
  };
  /** CPedAcquaintanceScanner on a script's passenger and the drive-by its decision maker answers a hate with
   * (nativeRiderThreat): TWAR7's OG Loc at Freddy and SMOKE3's Smoke at the roof actors. The scanner considers the
   * player, peds on foot and the script's other riders; it leaves a script or group drive-by alone. */
  const riderThreatDriveBys=()=>{
   const m=mission,peds=pedestrians,data=weapons.native;if(!m||!peds||!data||!scriptRiders.size)return;
   const groupOf=(h:number)=>{for(const g of m.groups.values())if(g.isMember(h))return g;return undefined;};
   const riders:{h:number;r:ScriptRider}[]=[];
   for(const r of scriptRiders){
    if(r.gone||r.health<=0||r.car.wrecked||r.car.disposed)continue;
    const h=m.peds.handleOf(r);
    if(h!==undefined&&m.peds.exists(h))riders.push({h,r});
   }
   // Models may arrive out of order. Keep the same handle order for scanner draws and ties.
   if(riders.length>1)riders.sort((a,b)=>a.h-b.h);
   for(const {h,r} of riders){
    // CTaskSimpleGangDriveBy ends once the threat is dead or gone, or out past the abort range after coming within it;
    // a drive-by the script gave meanwhile has displaced it.
    if(r.threat){
     const at=r.threat.position(),c=at&&r.car.car.body.translation();
     const d=at&&c&&Math.hypot(at.x-c.x,at.y-c.y,at.z-c.z);
     if(d!==undefined&&d<r.threat.range)r.threat.cameWithin=true;
     if(r.driveBy!==r.threat.driveBy||d===undefined||r.threat.cameWithin&&d>r.threat.range){if(r.driveBy===r.threat.driveBy)r.driveBy=undefined;r.threat=undefined;}
     continue;
    }
    if(r.driveBy||r.offset||r.seat==='driver'||r.decisionMaker===undefined)continue;
    // The cooldown starts at the scan, and expires while an active drive-by keeps scanning suspended.
    if(gameTimeMs<(r.nextThreatScanMs??=gameTimeMs+Math.random()*ACQUAINTANCE_RAISED_SECONDS*1000))continue;
    r.nextThreatScanMs=gameTimeMs+ACQUAINTANCE_SCAN_SECONDS*1000;
    if(!allowsScriptThreatScan(r.threatScanner,true,r.threatScanner?.duringScriptTask===true&&m.hasActiveScriptTask(h)))continue;
    const c=r.car.car.body.translation();
    const table=r.acquaintance??peds.pedTypeTable(r.pedType),hateMask=table.get(ACQUAINTANCE_HATE);if(!hateMask)continue;
    const type=nativePedType(r.pedType),sense=senseRange(type,r.ranges?.sense),group=groupOf(h);
    type Candidate={position:{x:number;y:number;z:number};pedType:number|undefined;sameGroup:boolean;eye:number;live:()=>{x:number;y:number;z:number}|undefined;attachment?:DriveByEntityTarget};
    const candidates:Candidate[]=[];
    if(sim.player.health>0)candidates.push({position:{...sim.player.position},pedType:0,sameGroup:!!group?.isMember(1),eye:PED_ORIGIN_HEIGHT,live:()=>sim.player.health>0?{...sim.player.position}:undefined});
    for(const p of peds.livingNear(c,sense)){
     const handle=m.peds.handleOf(p),sameGroup=handle!==undefined?!!group?.isMember(handle):p.follow&&!!group?.isMember(1);
     candidates.push({position:{...p.actor.player.position},pedType:nativePedType(pedTypeName(p)),sameGroup,eye:PED_ORIGIN_HEIGHT,live:()=>p.health>0&&peds.hasPed(p)?p.actor.player.position:undefined});
    }
    for(const other of riders)if(other.r!==r){
     const o=other.r,attachment:DriveByEntityTarget|undefined=o.offset?{kind:'ped',handle:other.h,offset:{x:0,y:0,z:0}}:undefined;
     const live=()=>o.gone||o.health<=0||o.car.disposed||o.car.wrecked?undefined:
      attachment?m.driveByTarget(attachment)?.position:o.car.car.body.translation();
     const position=live();if(!position)continue;
     candidates.push({position,pedType:nativePedType(o.pedType),sameGroup:!!group?.isMember(other.h),eye:0,live,attachment});
    }
    // CPed::OurPedCanSeeThisOne: a clear line past buildings and objects, eye to eye.
    const sees=(t:Candidate)=>{
     const from={x:c.x,y:c.y+ACQUAINTANCE_EYE_HEIGHT,z:c.z},to={x:t.position.x,y:t.position.y+t.eye+ACQUAINTANCE_EYE_HEIGHT,z:t.position.z};
     const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,length=Math.hypot(dx,dy,dz);
     return length<1e-3||!sim.world.castRay(new RAPIER.Ray(from,{x:dx/length,y:dy/length,z:dz/length}),length,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
    };
    const threat=closestHated(c,t=>(hateMask&(1<<t))!==0,candidates,sense,sees);if(!threat)continue;
    r.nextThreatScanMs=gameTimeMs+ACQUAINTANCE_RAISED_SECONDS*1000;
    const decisions=(slot:number)=>m.decisionMaker(slot);
    const groupDecisions=group?{decisionMaker:group.decisionMaker>=0?decisions(ScmDecisionMakers.indexOf(group.decisionMaker)):undefined}:undefined;
    if(!answersHateWithDriveBy(groupDecisions,decisions(r.decisionMaker)??peds.defaultDecisionMaker(r.decisionMaker),Math.random))continue;
    // An instant-hit gun, and the threat within the range the drive-by is given.
    const info=scriptRiderWeaponInfo(r);if(info?.fire!=='instant')continue;
    const range=threatDriveByRange(info.targetRange,sense),d=Math.hypot(threat.position.x-c.x,threat.position.y-c.y,threat.position.z-c.z);if(d>=range)continue;
    const q=r.car.car.body.rotation(),heading=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.x*q.x+q.y*q.y));
    const rightSide=(threat.position.x-c.x)*Math.cos(heading)+(threat.position.z-c.z)*-Math.sin(heading)>0;
    // Keep an attached target as a ped reference so FireInstantHit aims at its current spine, not a carrier point.
    const driveBy=newScriptDriveBy(threat.attachment??{kind:'live',position:threat.live},range,THREAT_DRIVE_BY_FREQUENCY,rightSide);
    r.driveBy=driveBy;r.threat={position:threat.live,range,cameWithin:true,driveBy};
   }
  };
  let pedestrians:WorldPedestrians|undefined;
  let fleet:import('./simulation/WorldFleet').WorldFleet|undefined;
  /** CShopping's gStoredVehicleMods: the upgrades STORE_CAR_MOD_STATE kept. */
  let storedVehicleMods:number[]=[];
  /** CVehicle::AddVehicleUpgrade's kind of an upgrade by its place (CarMod): hydraulics 0x10, nitro 0xF, stereo 0x11. */
  const upgradeKind=(place:{place:number;dummy:boolean}|undefined)=>!place||place.dummy?'part' as const:place.place===0x10?'hydraulics' as const:place.place===0xF?'nitro' as const:place.place===0x11?'stereo' as const:'part' as const;
  /** CVehicle::AddVehicleUpgrade on a car: its slot (eVehicleModSlot), its kind, and an automobile's nitro boosts; the
   * upgrade it replaced comes back (-1 for none). A bike or boat takes none here. */
  const fitVehicleUpgrade=(car:unknown,model:number)=>{
   const c=car as Partial<import('./simulation/WorldCar').WorldCar>,tables=fleet?.upgradeTables();
   if(!c.addUpgrade||!tables)return -1;
   const place=tables.upgradePlace(model),kind=upgradeKind(place);
   const replaced=c.addUpgrade(model,vehicleModSlot(place),kind,nitroBoostsFor(tables.upgradeName(model)));
   // The part drawn in its place (the one it replaced in that slot taken off first).
   if(isScriptCar(car)){if(replaced>=0)fleet?.removeUpgradePart(car,replaced);fleet?.drawUpgradePart(car,model);}
   return replaced;
  };
  /** CGarages::StoreCarInNearestImpoundingGarage, once the script's garages are loaded. */
  let impoundCar:((vehicle:import('./simulation/WorldCar').WorldCar|import('./simulation/WorldBike').WorldBike)=>void)|undefined;
  let worldZones:import('./assets/worldZones').WorldZones|undefined;
  const placeName=new NativePlaceName();
 // CTheScripts running the original MAIN.SCM, started once the world source hands over the script.
 let mission:import('./simulation/ScmMission').ScmMission|undefined;
 let missionStarting = false;
 // The script's tasks on CJ's own ped (TASK_GO_STRAIGHT_TO_COORD, TASK_PLAY_ANIM... on scplayer).
 /** The cutscene skip button this frame, and the keys it reads as they were last frame. */
 let cutsceneSkipNow=false;
 const iosCarDensity=new IosMissionCarDensity(),iosMtbikerBike=new IosMtbikerBike();
 /** The player's car while a script's driving task has it. */
 let playerCarTask:{car:ScriptCar|import('./simulation/WorldBike').WorldBike;drive:import('./simulation/ScriptCarMissions').ScriptCarTaskHandle}|undefined;
 /** TASK_AIM_GUN_AT_COORD on the player: the point his weapon is held on (renderer coordinates). */
 let scriptAim:Vector3|undefined;
 const playerTasks=new PlayerScriptTasks({
  startJetpack:()=>{sim.abortJetPack();sim.startJetPack();return true;},
  jetpackRunning:()=>!!sim.jetPack&&!sim.jetPack.finished,
  endJetpack:()=>{sim.abortJetPack();},
  animation:(file,name)=>pedestrians?.scriptAnimation(file,name)??Promise.resolve(undefined),
  duck:crouch=>{sim.setCrouched(crouch);},
  mobilePhone:start=>{phoneFor('player').use(start);},
  planNodeRoute:(feet,target,options)=>pedestrians?.planNodeRouteFrom(feet,target,options as never),
  groundUnder:(x,z,top)=>pedestrians?.groundUnder(x,z,top),
  roundCars:(feet,target)=>pedestrians?.roundCarsFrom(feet,target,fleet?.cars??(worldCar?[worldCar]:[])),
  // GET_CHAR_HEADING's degrees clockwise from north, as the renderer's yaw (plus half a turn).
  pedYaw:handle=>{try{const d=mission?.runtime.world?.pedHeading?.(handle);return d===undefined?undefined:d*Math.PI/180+Math.PI;}catch{return undefined;}},
  // The ped's origin, where CTaskSimpleUseGun's target entity stands.
  pedPoint:handle=>{try{const p=mission?.runtime.world?.pedPosition?.(handle);return p&&{x:p.x,y:p.z,z:-p.y};}catch{return undefined;}},
  aimAt:point=>{scriptAim=point&&new Vector3(point.x,point.y,point.z);},
  gunInfo:()=>{const info=weapons.inventory.info();return{clip:info?.clip??1,projectile:info?.fire==='projectile',thrown:!!info&&(info.flags&WEAPON_FLAG.throw)!==0,rate:40};},
  fireAt:point=>{const p=sim.player.position,eye={x:p.x,y:p.y+1.3,z:p.z},d={x:point.x-eye.x,y:point.y-eye.y,z:point.z-eye.z},l=Math.hypot(d.x,d.y,d.z)||1;return weapons.fire({origin:eye,direction:{x:d.x/l,y:d.y/l,z:d.z/l}});},
  throwing:()=>!!weapons.throwing,
  chatPartner:handle=>{const ped=onFoot(mission?.pedByHandle(handle));if(!ped||ped.health<=0)return undefined;const p=ped.actor.player.position,order=ped.order;return{position:{x:p.x,y:-p.z,z:p.y+PED_ORIGIN_HEIGHT},task:order?.kind==='chat'&&!order.partner?order.task:undefined};},
  enterCar:vehicle=>{
   const car=mission?.vehicles.entity(vehicle) as Partial<ScriptCar>|undefined;
   // A bike (TWAR7 sends CJ to a PCJ-600): the walk up to it and its jump-on clip, as the enter button from further
   // off gives them.
   const bike=car&&fleet?.bikes.has(car as never)?car as unknown as import('./simulation/WorldBike').WorldBike:undefined;
   if(bike){
    if(bike.disposed||bike.wrecked||bike.occupied||carEntry.active||bikeMount.active||bikeApproach)return false;
    bikeApproach=BikeApproach.start(bike,bikeMount,bikeEntryBlocked);
    return !!bikeApproach||bikeMount.active||bike.occupied;
   }
   if(!car||typeof car.setPedInAsDriver!=='function'||car.disposed||carEntry.active)return false;
   return carEntry.enter(car as ScriptCar);
  },
  driverApproachBlocked:vehicle=>{
   if(carEntry.cancelReason!=='blocked'&&carEntry.cancelReason!=='time')return false;
   const car=mission?.vehicles.entity(vehicle);
   return isScriptCar(car)&&!car.disposed&&!car.wrecked&&!car.occupied;
  },
  carDoorRoute:(vehicle,from,door,route)=>{
   const car=mission?.vehicles.entity(vehicle);
   if(isScriptCar(car)&&!car.disposed)return pedestrians?.carDoorRoute(car,from,door,route);
  },
  passengerSeat:(vehicle,requested,from)=>{
   const car=mission?.vehicles.entity(vehicle);
   if(!(isScriptCar(car)||isScriptBike(car))||car.disposed||car.wrecked)return undefined;
   const body=isScriptCar(car)?car.car.body:car.body;
   if(from&&!carDoorInRange(from,body.translation()))return undefined;
   return availablePassengerSeat(car,requested,isScriptCar(car)?car.scriptPassengerCapacity:car.maximumPassengers,from);
  },
  passengerDoor:(vehicle,seat)=>{
   const car=mission?.vehicles.entity(vehicle);if(!(isScriptCar(car)||isScriptBike(car))||car.disposed)return undefined;
   if(isScriptCar(car)){const local=carEntry.seatDoorPoint(car,seat);return local&&car.worldPoint(local);}
   if(isScriptBike(car)&&seat===0){const local=car.backSeat();return local&&car.worldPoint({...local,x:Math.max(Math.abs(car.assets.collision.bounds.min[0]),Math.abs(car.assets.collision.bounds.max[0]))+.6});}
   return undefined;
  },
  warpIntoCarAsPassenger:(vehicle,seat)=>warpPlayerPassenger(mission?.vehicles.entity(vehicle),seat),
  warpIntoCar:vehicle=>{const car=mission?.vehicles.entity(vehicle) as Partial<ScriptCar>|undefined;if(car&&typeof car.setPedInAsDriver==='function'&&!car.disposed&&!car.occupied){carEntry.cancel();carEntry.warpIn(car as ScriptCar);}},
  leaveCar:(vehicle,immediately)=>{
   // From a passenger seat he steps out beside it (the passenger's get-out clip is not ported).
   const ride=playerPassenger;
   if(ride&&!carEntry.seated){
    if(vehicle!==undefined&&mission?.vehicles.entity(vehicle)!==ride.car)return 'none';
    if(!immediately&&!ride.car.disposed&&!ride.car.canStepOut())return 'wait';
    return leavePassengerSeat(false,!immediately)?'none':'wait';
   }
   const bike=fleet?.occupiedBike;
   if(bike){
    if(vehicle!==undefined&&mission?.vehicles.entity(vehicle)!==bike)return 'none';
    if(!immediately&&bikeMount.active)return 'started';
    if(!immediately&&bikeMount.ready(bike))return bikeMount.dismount(bike)?'started':'none';
    if(!immediately&&!bike.canStepOut())return 'wait';
    bikeMount.abandon();bike.finishExit();return 'none';
   }
   const car=carEntry.car;
   if(!carEntry.seated||!car)return 'none';
   if(vehicle!==undefined&&mission?.vehicles.entity(vehicle)!==car)return 'none';
   // CTaskSimpleCarWaitToSlowDown: the script's sensible leave waits for the car to be still enough to step out of.
   if(!immediately&&!car.canStepOut())return 'wait';
   return carEntry.exit()?'started':'wait';
  },
  carState:()=>carEntry.seated||fleet?.occupiedBike||playerPassenger?'seated':carEntry.active||bikeApproach||bikeMount.active?'entering':'none',
  // CTaskComplexEvasiveDiveAndGetUp on CJ: turned along the dive, EV_DIVE held through the script's lie, then
  // GETUP_FRONT, through the same knockdown a fall gives him. Its extracted root shift passes through collision.
  dive:(yaw,lie)=>{
   const view=render.nativeCharacter;if(!view?.hasReaction('ev_dive')||carEntry.seated||playerPassenger)return false;
   sim.player.heading=yaw;const fall=view.reactionDuration('ev_dive')??2.33,getUp=playerFall(view,'ev_dive');
   sim.knockdown=fall+lie+getUp;sim.knockdownLie=lie;sim.knockdownGetUp=playerGetUp=getUp;playerDive={elapsed:0,duration:fall};view.playReaction('ev_dive',fall+lie);return true;
  },
  diving:()=>sim.knockdown>0,
  jumpState:()=>{
   if(sim.player.swimming||sim.player.crouched)return 'unavailable';
   if(sim.climbing||sim.playerInAir||(!sim.player.grounded&&sim.jumpLaunched)||sim.hitHead>0||render.nativeCharacter?.jumping)return 'jumping';
   return sim.player.grounded&&!sim.playerFrozen&&!sim.playerHeld&&sim.knockdown<=0?'ready':'waiting';
  },
  cancelJump:()=>{render.nativeCharacter?.cancelJumpLaunch();sim.cancelClimb();},
  fallAndGetUp:(clip,lie)=>{
   const view=render.nativeCharacter;if(!view?.hasReaction(clip)||sim.player.health<=0)return undefined;
   startPlayerKnockdown(view,clip,lie);
   // Clearing the script task must leave a newer damage or landing reaction in place.
   const version=playerFallVersion,active=()=>version===playerFallVersion&&sim.knockdown>0&&sim.player.health>0;
   return {active,abort:()=>{
    if(!active())return;
    sim.knockdown=sim.knockdownLie=sim.knockdownGetUp=0;
    sim.onFlushPlayerTasks?.(true);
   }};
  },
  // The player's driving tasks: the car he sits in, or the bike he rides, the one the script names, drives on its
  // autopilot.
  startCarTask:order=>{
   const car=carEntry.seated?carEntry.car:fleet?.occupiedBike;
   if(!car||mission?.vehicleByHandle(order.vehicle)!==car)return false;
   car.scriptDriven=true;
   const drive=order.kind==='carTempAction'?scriptCars.tempAction(car,order.action,order.seconds):
    scriptCars.startCoordinateTask(car,{x:order.x,y:order.z,z:-order.y},{
     ...order,targetBlocked:goal=>playerDriveScan.blocked('player',car,toNative(goal)),
    });
   playerCarTask={car,drive};
   return true;
  },
  carTaskRunning:()=>{const task=playerCarTask;return !!task&&!task.car.disposed&&task.car.occupied&&task.drive.running();},
  endCarTask:()=>{
   const task=playerCarTask;playerCarTask=undefined;if(!task)return;
   task.drive.cancel();scriptCars.releasePlayerCar(task.car);
  },
  lookAtPoint:(x,y,z,seconds)=>{pedestrians?.playerLookAtPoint({x,y:z,z:-y},seconds);},
  die:()=>{sim.killPlayer();},
  lookAt:(target,seconds)=>{const ped=onFoot(mission?.pedByHandle(target));if(ped&&typeof ped==='object')pedestrians?.playerLookAtPed(ped,seconds);},
  clearLookAt:()=>{pedestrians?.clearPlayerLookAt();},
  placeOnGround:(x,z,originY)=>{
   const ground=pedestrians?.groundUnder(x,z,(originY??sim.player.position.y+1+50)+.5);if(ground===undefined)return;
   sim.flushPlayerTasks();sim.placePlayerFeet(x,ground,z);
  },
 });
 // CCarAI's coordinate missions for the cars the script's own drivers take somewhere.
 // The car path nodes are read the first time a script drives a car.
 let scriptCarPathsReady:import('./simulation/ScriptCarMissions').ScriptCarPaths|undefined,scriptCarPathsAsked=false;
 const scriptCars=new ScriptCarMissions(()=>{
  if(!scriptCarPathsAsked){scriptCarPathsAsked=true;void Promise.all([import('./assets/staticWorldArchive'),import('./assets/worldPaths')]).then(async([{openStaticWorld},{worldPaths}])=>{
   const paths=worldPaths(await openStaticWorld(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href));
   const p=sim.player.position;await paths.loadAround(p.x,p.z);scriptCarPathsReady=paths;
  }).catch(()=>{scriptCarPathsAsked=false;});}
  return scriptCarPathsReady;
 });
 // The player the missions against him chase: where he is, the car he drives, and how fast he goes.
 scriptCars.ground=(x,z,from)=>{const hit=sim.world.castRay(new RAPIER.Ray({x,y:from,z},{x:0,y:-1,z:0}),40,true,RAPIER.QueryFilterFlags.ONLY_FIXED);return hit?from-hit.timeOfImpact:undefined;};
 // The cars on the road for FindMaximumSpeedForThisCarInTraffic, in native axes.
 scriptCars.traffic=()=>{
  const views=[];
  if(fleet)for(const vehicle of roadVehicles(fleet))views.push(roadVehicleView(vehicle));
  return views;
 };
 type DriveScanVehicle=ScriptCar|import('./simulation/WorldBike').WorldBike|WorldPlane|WorldBoat|WorldTrain;
 type DriveScanRef={body:Pedestrian|ScriptRider;scan?:NativeDriveTargetScan<DriveScanPed,DriveScanVehicle>};
 type DriveScanPed=DriveScanRef|'player';
 const driveScanRefs=new WeakMap<Pedestrian|ScriptRider,DriveScanRef>();
 const driveScanRef=(body:Pedestrian|ScriptRider)=>{
  let ref=driveScanRefs.get(body);
  if(!ref){ref={body};driveScanRefs.set(body,ref);}
  return ref;
 };
 const playerRide=()=>playerPassenger?.car??(worldCar?.occupied?worldCar:fleet?.occupied)??fleet?.occupiedBike??fleet?.occupiedBoat??fleet?.occupiedPlane;
 scriptCars.player=()=>({position:sim.player.position,heading:sim.player.heading,vehicle:playerRide(),velocity:{x:sim.lastMove.velocity.x,y:0,z:sim.lastMove.velocity.z}});
 let weaveSamples:WeaveTraffic|undefined,roadHazardSamples:RoadTrafficHazards|undefined,pedTrafficSamples:WeavePed[]|undefined;
 const trafficPeds=()=>{
  if(pedTrafficSamples)return pedTrafficSamples;
  const peds:WeavePed[]=[];
  for(const ped of pedestrians?.scanPeds??[]){
   if(ped.collider.isEnabled()){
    const p=ped.actor.player.position;
    peds.push({position:{x:p.x,y:-p.z,z:p.y+PED_ORIGIN_HEIGHT}});
   }
  }
  if(!playerRide()&&sim.playerCollider.isEnabled()){
   const p=sim.player.position;
   peds.push({position:{x:p.x,y:-p.z,z:p.y+PED_ORIGIN_HEIGHT},player:true});
  }
  return pedTrafficSamples=peds;
 };
 const roadHazards=()=>{
  if(roadHazardSamples)return roadHazardSamples;
  const barriers=importedScene?.roadBarriers()??[];
  if(mission)scriptObjectViews?.appendRoadBarriers(mission.scriptObjects(),barriers);
  police?.appendRoadblockBarriers(barriers);
  return roadHazardSamples={peds:trafficPeds().map(ped=>ped.position),barriers};
 };
 scriptCars.roadHazards=roadHazards;
 const weaveTraffic=()=>{
  if(weaveSamples)return weaveSamples;
  const playerVehicle=playerRide(),vehicles=new Map<object,WeaveVehicle>();
  for(const {vehicle} of fleet?.nativeVehicles()??[]){
   const bounds=(vehicle instanceof WorldTrain?vehicle.asset:vehicle.assets).collision?.bounds;
   if(!bounds)continue;
   const body=vehicle.car.body,position=toNative(body.translation()),q=body.rotation(),v=body.linvel();
   const {right,forward,up}=nativeQuaternionBasis({x:q.x,y:-q.z,z:q.y,w:q.w});
   const [x,y,z]=bounds.center;
   let collision=false;
   if(body.isEnabled())for(let i=0;i<body.numColliders();i++){
    const shape=body.collider(i);if(shape.isEnabled()&&!shape.isSensor()){collision=true;break;}
   }
   vehicles.set(vehicle,{position,right,forward,collision,player:vehicle===playerVehicle,
    centre:{x:position.x+right.x*x+forward.x*y+up.x*z,y:position.y+right.y*x+forward.y*y+up.y*z},
    moveSpeed:{x:v.x/50,y:-v.z/50},boundsMin:{x:bounds.min[0],y:bounds.min[1]},boundsMax:{x:bounds.max[0],y:bounds.max[1]},
    escortTarget:isScriptDrivable(vehicle)?scriptCars.weaveEscortTarget(vehicle):undefined});
  }
  const objects=importedScene?.weaveObjects(sim.player.position)??[];
  if(mission)scriptObjectViews?.appendWeaveObjects(mission.scriptObjects(),objects);
  return weaveSamples={vehicles,peds:trafficPeds(),objects};
 };
 scriptCars.weaveTraffic=weaveTraffic;
 const driveScanWorld:DriveTargetScanWorld<DriveScanPed,DriveScanVehicle>={
  *peds(){for(const p of pedestrians?.scanPeds??[])yield driveScanRef(p);for(const r of scriptRiders)yield driveScanRef(r);yield 'player';},
  *vehicles(){if(fleet)for(const {vehicle} of fleet.nativeVehicles())yield vehicle;},
  ped:p=>{
   if(p==='player'){
    const vehicle=playerRide(),q=sim.player.position;
    return {position:seatedPedMatrix(vehicle,playerPassenger?playerPassenger.seat-1:'driver')?.position??{x:q.x,y:-q.z,z:q.y+PED_ORIGIN_HEIGHT},dead:sim.player.health<=0};
   }
   const body=p.body;
   if('rider' in body){
    if(body.gone||body.car.disposed)return undefined;
    const position=riderPedOrigin(body);
    return position?{position,dead:body.health<=0}:undefined;
   }
   if(!pedestrians?.hasPed(body))return undefined;
   const q=body.actor.player.position;
   return {position:{x:q.x,y:-q.z,z:q.y+PED_ORIGIN_HEIGHT},dead:body.deathState==='dead'};
  },
  vehicle:v=>{
   if(v.disposed)return undefined;
   const radius=(v instanceof WorldTrain?v.asset:v.assets).collision?.bounds.radius;
   return radius===undefined?undefined:{position:toNative(v.car.body.translation()),radius};
  },
 };
 const playerDriveScan=new NativeDriveTargetScan(driveScanWorld);
 const stepDriveScans=()=>{
  playerDriveScan.tick('player',{alive:sim.player.health>0,player:true,seated:!!playerRide(),range:15});
  const npc=(p:Pedestrian|ScriptRider,seated:boolean)=>{
   const ref=driveScanRef(p);
   (ref.scan??=new NativeDriveTargetScan(driveScanWorld)).tick(ref,{alive:p.health>0,seated,missionCreated:true,range:senseRange(nativePedType(pedTypeName(p)),p.ranges?.sense)});
  };
  for(const p of pedestrians?.scanPeds??[])if(p.mission&&!p.collisionWait)npc(p,false);
  for(const r of scriptRiders)if(!r.gone&&!r.car.disposed)npc(r,!r.offset);
 };
 // HIDE_CHAR_WEAPON_FOR_SCRIPTED_CUTSCENE and FREEZE_CHAR_POSITION on the player.
 let playerWeaponHiddenByScript=false,playerAreaCode=0;
 /** Each CRRY_PRTIAL request, so a clip that loads after the load was put down does not lift the arms again. */
 let carryPoseGeneration=0;
 const scriptCarryPoseGenerations=new WeakMap<object,number>();
 // CTaskComplexUseMobilePhone on the player and on the script's peds.
 const phones=new Map<unknown,PlayerPhone>();
 const phoneFor=(key:unknown)=>{let phone=phones.get(key);if(!phone){phone=new PlayerPhone(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href,(file,name)=>pedestrians?.scriptAnimation(file,name)??Promise.resolve(undefined));phones.set(key,phone);}return phone;};
 const playerTaskBody=()=>({position:sim.player.position,heading:sim.player.heading,speed:sim.player.speed,onFoot:sim.playerCollider.isEnabled(),view:render.nativeCharacter});
 /** TheText (text/american.gxt). */
 let theText:import('./assets/gxt').NativeText|undefined;
 void import('./assets/gxt').then(m=>m.loadNativeText(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href)).then(t=>{theText=t;}).catch(e=>console.error('AMERICAN.GXT failed to load',e));
  let wasRiding=false;
  let tankTurret:TankTurret=initialTankTurret(),tankLastFire=-Infinity,tankGunWasDown=false;
  // m_fDoomHorizontalRotation / m_fDoomVerticalRotation are each CAutomobile's own: every Rhino, fire truck and S.W.A.T.
  // van keeps its turret or nozzle where it was left.
  const turretAims=new WeakMap<object,TankTurret>(),cannonAims=new WeakMap<object,CannonAim>();
  let cannonAim:CannonAim=initialCannonAim(),cannonFrame=0,cannonClock=0,cannonFiring=false;const waterCannon=new WaterCannon();
  /** CWaterCannons' other slots: one cannon for each fire engine answering a fire. */
  const npcCannons=new Map<import('./simulation/WorldCar').WorldCar,WaterCannon>();
  let gangWars:GangWars|undefined,gangWarBlip:{position:{x:number;y:number;z:number};gang:number;visible:boolean}|undefined;
  let worldGenerators:import('./assets/worldCarGenerators').WorldCarGenerator[]=[];
  let stuntJumps:StuntJumps|undefined,savePoints:ScmSavePoint[]=[],scriptSaveDiscs=false;
  let queuedCheckpoint:{point:ScmSavePoint;handle:number}|undefined;
  let flightSchoolLayout:FlightSchoolLayout|undefined;
  /** A window the step waits for: a save point's, a restart's from indoors, or (`script`) the scene a script's teleport or
   * SET_AREA_VISIBLE took the player into, where he stays as the script put him. */
  type TerrainTransferRequest={requestId:number;timer?:ReturnType<typeof setTimeout>};
  type SavedTerrainLocation={
    x:number;y:number;z:number;heading:number;quiet?:boolean;area?:number;enexStack?:number[];enexLinks?:[number,number][];script?:boolean;cutscene?:typeof cutsceneFocus};
  type LiveTerrainTransfer=TerrainTransferRequest&SavedTerrainLocation&{
    kind:'restart'|'script';failures:number;allowEmptyExterior?:boolean};
  type SavedTerrainTransfer=LiveTerrainTransfer|TerrainTransferRequest&SavedTerrainLocation&{kind:'checkpoint'|'cutscene'};
  let savedTransfer:SavedTerrainTransfer|undefined,savedTransferInstalling=false,scriptAreaHold=false;
  /** Saved driving/body stats restore after MAIN/INITIAL defaults, at the same INTRO boundary as saved-world return. */
  let startupStatsBound=false;
  /** Whether a loaded game has had the new game's INTRO ended for it. */
  let introSkipped=false;
  /** When the new game's opening black was put up (play pressed with no save), until INTRO or a failure takes it over. */
  let openingHoldAt:number|undefined;
  let storyStartupMessage: string | undefined;
  /** CEntryExitManager and the teleport CEntryExit::TransitionFinished waits on while the spawn point's area streams. */
  let entryExits:EntryExitManager|undefined,interiorTransfer:(TerrainTransferRequest&{transition:EntryExitTransition})|undefined;
  let propertyAccess:readonly import('./assets/scmPropertyAccess').ScmPropertyAccess[]=[];
  /** How long CJ has been in SWIM_BACK_TO_SURFACE, for its SWIM_JUMPOUT and CLIMB_jump. */
  let swimJumpoutSeconds:number|undefined;
  let importedScene: ReturnType<typeof import('./simulation/nativeScene').installNativeScene> | undefined;
  let sceneInBroadPhase:typeof importedScene;
  function refreshInstalledSceneQueries(){
   if(sceneInBroadPhase===importedScene)return;
   sim.refreshCollisionQueries();
   sceneInBroadPhase=importedScene;
   importedScene?.syncShadowReceiverRevision();
  }
  const scriptGroundSurfaceKind=(collider:import('@dimforge/rapier3d-compat').Collider)=>
   scriptObjectViews?.objectForCollider(collider.handle)!==undefined?'object':importedScene?.sources.get(collider.handle)?.entityKind;
  const isScriptGround=(collider:import('@dimforge/rapier3d-compat').Collider)=>scriptGroundSurfaceKind(collider)!=='object';
  let buildingSwaps=new NativeBuildingSwaps(),buildingSwapDataset:string|undefined;
  const buildingModels=new Map<number|string,{part?:import('./assets/scene').ScenePart;error?:string}>();
  let surfaceSprint:Map<number,boolean>|undefined,surfaceClimbable:Map<number,boolean>|undefined,surfaceSteep:Map<number,boolean>|undefined,surfaceSoftLand:Map<number,boolean>|undefined;
  let surfacePavement:Map<number,boolean>|undefined;
  let surfaceSprintBlocked=false;
  /** CPlayerPedData::m_bPlayerSprintDisabled: the script's DISABLE_PLAYER_SPRINT, or CTaskComplexUseGoggles running. */
  const playerSprintDisabled=()=>!!mission?.runtime.game.playerInfo.sprintDisabled||!!weapons.goggles;
  /** The fire button got through to an aimed gun this step (m_LastCmd FIRE for CTaskSimpleUseGun::SetMoveAnim). */
  let gunFiring=false;
  /** A tap during the handoff to a first-person weapon camera. */
  let pendingScopeFire:number|undefined;
  /** The weapon whose CTaskSimpleUseGun the fire button started without the target button, while that task runs. */
  let hipGun:number|undefined;
  let climbsSeen=0;
  /** CPad::ExitVehicleJustDown this frame. */
  let exitJustDown=false;
  let surfaceAudio: ReturnType<typeof readSurfaceAudio> | undefined;
  let roadSurfaces:Awaited<ReturnType<typeof import('./assets/worldRoadMaterials').loadWorldRoadMaterials>>|undefined;
  const render = new GameRenderer(canvas, sim);
  const progressionRef:{current?:Progression}={};
  const party = new PartyMode(render.scene, () => {
   const networkCar=fleet?.occupied;
   return { ...sim.player.position, heading: sim.player.heading, speed:sim.player.speed,
    sprinting:sim.player.sprintInputHeld&&sim.player.speed>5, walking:sim.player.speed>0.1&&sim.player.speed<2.6,
    grounded:sim.player.grounded, crouched:sim.player.crouched,
    vehicleId:networkCar?.networkId,vehicleControls:networkCar?.networkId?networkCar.networkControlState():undefined };
  }, app, {
    read:()=>{
      if(progressionRef.current)return progressionRef.current.getShareableSave();
      try{
        const url=new URL(location.href),slot=readCheckpointSlot(url.searchParams.get('load-slot'))??1;
        const key=slot===1?PROGRESSION_STORAGE_KEY:`${PROGRESSION_STORAGE_KEY}.slot${slot}`;
        const readStored=(storageKey:string):string|undefined=>{
          const value=localStorage.getItem(storageKey);
          return typeof value==='string'?value:undefined;
        };
        return readStored(PROGRESSION_SHARED_KEY)??readStored(key);
      }catch{return undefined;}
    },
    write:record=>{
      if(progressionRef.current)return progressionRef.current.receiveSharedSave(record);
      try{localStorage.setItem(PROGRESSION_SHARED_KEY,record);return true;}catch{return false;}
    },
  },()=>render.nativeCharacter?.createNetworkReplica(),{
   setAuthority:host=>{pedestrians?.setNetworkAuthority(host);fleet?.setNetworkAuthority(host);},
   snapshot:()=>({peds:pedestrians?.networkSnapshot()??[],cars:fleet?.networkSnapshot()??[]}),
   applySnapshot:snapshot=>{
    if(Array.isArray(snapshot)){pedestrians?.applyNetworkSnapshot(snapshot);return;}
    if(snapshot&&typeof snapshot==='object'){
     const shared=snapshot as {peds?:unknown;cars?:unknown};
     pedestrians?.applyNetworkSnapshot(shared.peds);fleet?.applyNetworkSnapshot(shared.cars);
    }
   },
   applyNpcHit:hit=>pedestrians?.applyNetworkNpcHit(hit),
   applyCarHit:(id,hit)=>fleet?.applyNetworkCarHit(id,hit),
   applyDrivers:members=>fleet?.applyNetworkDrivers(members),
  });
  const occupants=new VehicleOccupants(render.scene,new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href);
  const sirens=new SirenLights();
  const skids=new Skidmarks(render.scene);
  const wakes=new BoatWakes(render.scene);
  /** Swim roles from the packaged swim.ifp once loaded (idempotent). */
  const swimChecked=new WeakSet<NonNullable<typeof render.nativeCharacter>>();
  const installSwimClips=()=>{
   const character=render.nativeCharacter;if(!character||swimChecked.has(character))return;
   const get=(name:string)=>carEntry.clips.peek('swim',name);
   const tread=get('Swim_Tread'),breast=get('Swim_Breast'),crawl=get('SWIM_crawl'),under=get('Swim_Under'),glide=get('Swim_Glide'),dive=get('Swim_Dive_Under');
   if(!tread||!breast||!crawl||!under||!glide||!dive)return;
   // Workshop replacements may have their own rig and coordinate convention.
   // Packaged CJ tracks must not be bound to those skeletons each render frame.
   swimChecked.add(character);
   if(!character.supportsNativeClips([tread,breast,crawl,under,glide,dive]))return;
   const track=(clip:import('./assets/ifp').NativeAnimation)=>clip.tracks.findIndex(t=>t.boneId===0&&t.translations);
   if(track(breast)<0||track(crawl)<0||track(under)<0)return;
   character.installSwim({tread:{clip:tread},breast:{clip:breast,track:track(breast)},crawl:{clip:crawl,track:track(crawl)},under:{clip:under,track:track(under)},glide:{clip:glide},dive:{clip:dive}});
  };
  // A clothing change rebuilds the live appearance without restarting the
  // motion group. The latter is selected by the body stats alone.
  let builtBody:{fat:number;muscle:number}|undefined,wantedMotion:'fat'|'muscular'|undefined|null=null,motionCharacter:object|undefined;
  let playerBody:PlayerAppearance|undefined;
  const rebuildPlayerIfNeeded=()=>{
   const game=mission?.runtime.game;if(!game)return;
   const fat=game.stats.get(21),muscle=game.stats.get(23);
   if(!builtBody||builtBody.fat!==fat||builtBody.muscle!==muscle){
    builtBody={fat,muscle};wantedMotion=playerMotionGroupToLoad(fat,muscle);
   }
   const body=playerBody;
   if(!body||render.nativeCharacter!==body.character)return;
   const next=playerAppearance(fat,muscle,game.clothes);
   if(body.requested.key===next.key)return;
   void body.update(next,(built,headOnly)=>{
    if(!alive||playerBody!==body||render.nativeCharacter!==body.character)return false;
    return render.nativeCharacter.replaceBody(built.model,built.textures,headOnly);
   }).catch(error=>{if(import.meta.env.DEV)console.warn('Player body rebuild failed',error);});
  };
  const applyPlayerMotionGroup=()=>{
   const character=render.nativeCharacter;if(!character)return;
   // A new player model (clothes, a skin) is built with the group of the last build.
   if(character!==motionCharacter&&builtBody&&wantedMotion===null)wantedMotion=playerMotionGroupToLoad(builtBody.fat,builtBody.muscle);
   motionCharacter=character;if(wantedMotion===null)return;
   if(wantedMotion===undefined){character.setMotionGroup(undefined);wantedMotion=null;return;}
   const group=wantedMotion,names=PLAYER_MOTION_CLIPS[group];
   const clips=Object.fromEntries(Object.entries(names).map(([slot,name])=>[slot,carEntry.clips.peek(group,name)])) as Record<keyof typeof names,import('./assets/ifp').NativeAnimation|undefined>;
   if(Object.values(clips).some(c=>!c))return;
   wantedMotion=null;
   const all=Object.values(clips) as import('./assets/ifp').NativeAnimation[];
   if(!character.supportsNativeClips(all))return;
   const track=(clip:import('./assets/ifp').NativeAnimation)=>clip.tracks.findIndex(t=>t.boneId===0&&t.translations&&t.times.length);
   if([clips.walk!,clips.run!,clips.sprint!,clips.walkStart!].some(c=>track(c)<0))return;
   const moving=(clip:import('./assets/ifp').NativeAnimation)=>({clip,track:track(clip)});
   character.setMotionGroup(group,{walk:moving(clips.walk!),run:moving(clips.run!),sprint:moving(clips.sprint!),walkStart:moving(clips.walkStart!),idle:{clip:clips.idle!}});
  };
  const carEntry=new CarEntry(sim,new VehicleAnimationLibrary(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href));
  carEntry.scriptPassengerSeatTaken=(car,seat)=>scriptPassengerOccupies(car,seat)||pedestrians?.busSeatTaken(car,seat)===true;
  /** The player's bike mount and dismount through the bike's animation group (shares the clip library). */
  const bikeMount=new BikeMount(sim,carEntry.clips);
  let bikeApproach:BikeApproach|undefined;
  // The touch hint, the search on a press and the final mount must agree. Check the path
  // from the player's torso to the saddle, including before the instant-mount fallback.
  const bikeEntryBlocked=(bike:import('./simulation/WorldBike').WorldBike)=>{
    const handle=mission?.vehicles.handleOf(bike);
    if(handle!==undefined&&mission?.peds.seatTaken(handle,'driver'))return true;
    const p=sim.player.position,q=bike.body.translation(),from={x:p.x,y:p.y+.9,z:p.z};
    const dx=q.x-from.x,dy=q.y+.45-from.y,dz=q.z-from.z,length=Math.hypot(dx,dy,dz);
    return length>.01&&!!sim.world.castRay(new RAPIER.Ray(from,{x:dx/length,y:dy/length,z:dz/length}),length,true,
      RAPIER.QueryFilterFlags.ONLY_FIXED|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
  };
  const entryTarget=(shown?:EntryTarget)=>fleet&&vehicleForEntry(fleet,sim.player,
    car=>!!carEntry.entrySide(car),bike=>!bikeTooFastToBoard(bike)&&!bikeEntryBlocked(bike),shown);
  const borrowedTrafficDrivers=new WeakMap<ScriptCar,ScriptRider>();
  const pendingRandomPassengers=new Set<{car:ScriptCar;model:string}>();
  type BorrowedPopulationSeat={rider:ScriptRider;entry?:{owner:NonNullable<typeof mission>;handle:number}};
  const borrowedPopulationSeats=new WeakMap<object,BorrowedPopulationSeat>();
  const borrowPopulationSeat=(seat:PopulationScriptSeat):BorrowedPopulationSeat=>{
   const existing=borrowedPopulationSeats.get(seat);if(existing)return existing;
   const car=seat.car,rider:ScriptRider={rider:true,car,seat:seat.seat===0?'driver':seat.seat-1,model:seat.model,pedType:seat.pedType,populationSeat:seat,
    heading:car.heading(),accuracy:seat.accuracy??60,gone:false,invulnerable:false,
    get health(){return seat.health;},set health(value){seat.health=value;},
    get armour(){return seat.armour;},set armour(value){seat.armour=value;}};
   const borrowed={rider};borrowedPopulationSeats.set(seat,borrowed);return borrowed;
  };
  const beginPopulationSeatExit=(seat:PopulationScriptSeat|undefined)=>{
   const rider=seat&&borrowedPopulationSeats.get(seat)?.rider,owner=mission;
   const handle=rider&&owner?.peds.handleOf(rider);
   if(handle!==undefined)owner?.peds.beginPopulationExit(handle);
  };
  const boardPopulationCrew=(id:number,scriptSeat?:()=>PopulationScriptSeat)=>pedestrians?.boardOfficer(id,scriptSeat&&((ped:Pedestrian)=>{
   const owner=mission,handle=owner?.peds.handleOf(ped);
   if(!owner||handle===undefined)return;
   const borrowed=borrowPopulationSeat(scriptSeat());borrowed.entry={owner,handle};
   owner.peds.beginPopulationEntry(handle,borrowed.rider);
  }))??false;
  const seatPopulationCrew=(seat:PopulationScriptSeat)=>{
   const borrowed=borrowedPopulationSeats.get(seat),entry=borrowed?.entry;
   if(!borrowed||!entry||entry.owner!==mission)return;
   const {owner,handle}=entry;borrowed.entry=undefined;
   owner.peds.seatPopulationPed(handle,owner.vehicles.handleFor(seat.car,seat.car.modelId),borrowed.rider.seat);
  };
  const spawnPopulationFromSeat=(seat:PopulationScriptSeat|undefined,position:{x:number;y:number;z:number},spawn:()=>Promise<Pedestrian|undefined>)=>{
   const owner=mission,borrowed=seat&&borrowedPopulationSeats.get(seat);
   if(borrowed?.rider.gone)return Promise.resolve(undefined);
   const entry=borrowed?.entry;
   const handle=borrowed&&(owner?.peds.handleOf(borrowed.rider)??(entry?.owner===owner?entry?.handle:undefined));
   const making=spawn();
   if(handle!==undefined)owner?.peds.leavePopulationSeat(handle,toNative(position),()=>making);
   return making;
  };
  const spawnPoliceOfficer=(seat:PopulationScriptSeat|undefined,model:string,weapon:number,position:{x:number;y:number;z:number},heading:number,
   crew?:{unit:object;seat:number;roadblock?:boolean;crouchWhenShooting?:boolean},accuracy?:number,lying?:Parameters<WorldPedestrians['spawnOfficer']>[7],vitals?:{health:number;armour:number},canCreate?:()=>boolean,lastVehicle?:Pedestrian['lastVehicle'],fleeFire=false)=>
   spawnPopulationFromSeat(seat,position,async()=>{
    const release=crew?.roadblock?undefined:pedestrians?.holdVehiclePedInCensus({pedType:'COP'});
    let officer:Pedestrian|undefined;
    try{
     await pedestrians?.spawnOfficer(model,weapon,position,heading,crew,accuracy,!!crew?.roadblock,lying,vitals,ped=>{
      release?.();ped.lastVehicle=lastVehicle??seat?.car;officer=ped;
      if(fleeFire&&ped.lastVehicle)pedestrians?.startVehicleFireFlee(ped,ped.lastVehicle);
     },canCreate,seat||lastVehicle?'vehicleExit':'path');
     return officer;
    }finally{release?.();}
   });
  const spawnPopulationCorpse=(seat:PopulationScriptSeat|undefined,model:string|number,position:{x:number;y:number;z:number},heading:number,scorched:boolean,corpse?:{armour?:number;accounted?:boolean},gang?:number)=>{
   void spawnPopulationFromSeat(seat,position,()=>new Promise(resolve=>{
    if(!pedestrians?.spawnDead(model,position,heading,gang,false,scorched,corpse,resolve))resolve(undefined);
   }));
  };
  const evictPopulationCorpse=(car:ScriptCar,model:string,corpse?:{armour?:number;accounted?:boolean},scriptSeat?:PopulationScriptSeat)=>{
   const spawn=(position:{x:number;y:number;z:number},heading:number)=>spawnPopulationCorpse(scriptSeat,model,position,heading,car.wrecked,corpse,car.gang);
   if(!carEntry.evictDriver(car,spawn)){const seat=car.seat('left');spawn(seat?car.worldPoint(seat):car.car.body.translation(),car.heading());}
  };
  const spawnTrafficDriverOnFoot=(car:ScriptCar,position:{x:number;y:number;z:number},spawn:(settled?:(ped:Pedestrian|undefined)=>void)=>boolean|undefined)=>{
   const keep=traffic?.takeEscapeDriverKeep(car);
   const publish=(settled?:(ped:Pedestrian|undefined)=>void)=>spawn(ped=>{
    if(ped){ped.lastVehicle=car;if(keep)pedestrians?.restoreEscapeDriver(ped,keep);}
    settled?.(ped);
   });
   const owner=mission,rider=borrowedTrafficDrivers.get(car),handle=rider&&owner?.peds.handleOf(rider);
   if(handle===undefined||!owner)return publish();
   let started:boolean|undefined;
   const transferred=owner.peds.leavePopulationSeat(handle,toNative(position),()=>new Promise(resolve=>{
    started=publish(resolve);
    if(!started)resolve(undefined);
   }));
   return transferred?started:publish();
  };
  const fleeTrafficCar=(car:ScriptCar,safe:number,from:{x:number;y:number;z:number},vehicle?:()=>{x:number;y:number;z:number}|undefined)=>{
   const driver=traffic?.driverOf(car);
   return carEntry.evictDriver(car,(position,heading)=>spawnTrafficDriverOnFoot(car,position,settled=>pedestrians?.spawnFleeing(driver?.model??occupants.driverModel(car),position,heading,undefined,{from,safe,vehicle},driver?.vitals,settled)));
  };
  // CEventDraggedOutCar::AffectsPed needs a living ped: a driver who died in his seat is dragged out a corpse.
  const scriptExitFor=(rider:ScriptRider,clearTask=true,onFootExit?:(ped:Pedestrian)=>void):import('./simulation/CarEntry').LeavingDriver=>{
   const {car,seat}=rider;
   const owner=mission,handle=owner?.peds.handleOf(rider);
   return {model:rider.model,vitals:{health:rider.health,armour:rider.armour??0},dead:rider.health<=0,deathAccounted:rider.diedInSeat,cantBeDraggedOut:rider.cantBeDraggedOut,soundSource:rider,
    scriptExit:{
     begin(){
      rider.exitingSeat=true;
      if(clearTask&&owner&&handle!==undefined)owner.beginScriptOccupantExit(handle,rider);
     },
     place(position,heading,lying,release){
      if(rider.gone||owner!==mission){release();return true;}
      if(handle===undefined||!owner?.peds.exists(handle)){
       rider.gone=true;scriptRiders.delete(rider);return false;
      }
      if(owner.peds.entity(handle)!==rider||!owner.peds.rideOf(handle)){release();return true;}
      if(seat==='driver'&&rider.health<=0)car.driverDead=false;
      owner.peds.detachFromCar(handle,toNative(position),entity=>{
       const foot=onFoot(entity);
       if(foot){
        foot.actor.player.heading=heading;
        if(foot.health>0){
         if(onFootExit)onFootExit(foot);
         else pedestrians?.layDragged(foot,lying);
        }
       }
       release();
      },rider.model);
      return true;
     },
    }};
  };
  const scriptOccupantExit=(car:ScriptCar,seat:ScriptRider['seat'])=>{
   const rider=scriptRiderInSeat(car,seat);
   return rider&&scriptExitFor(rider);
  };
  const animateScriptOccupantExit=(car:unknown,ped:unknown,seat:'driver'|number,stillSeated:()=>boolean,onFootExit?:(ped:Pedestrian)=>void)=>{
   const owner=mission,rider=asRider(ped);
   if(!owner||!rider||rider.exitingSeat||!isScriptCar(car))return;
   return carEntry.exitScriptOccupant(car,seat,scriptExitFor(rider,false,onFootExit),{
    stillSeated:()=>owner===mission&&!rider.gone&&stillSeated(),
    cancel(){
     rider.exitingSeat=false;
     if(seat!=='driver'||car.disposed||car.wrecked||owner!==mission)return;
     const vehicle=owner.vehicles.handleOf(car);
     if(vehicle!==undefined&&owner.peds.driverOf(vehicle)!==undefined)car.driverOut=false;
    },
   });
  };
  const scriptVehicleStill=(car:unknown)=>{
   const body=attachedBody(car);if(!body)return true;
   const v=body.linvel(),w=body.angvel(),q=body.rotation();
   return canPedStepOutCar(1-2*(q.x*q.x+q.z*q.z),{x:v.x/50,y:-v.z/50,z:v.y/50},{x:w.x/50,y:-w.z/50,z:w.y/50},car instanceof WorldBoat);
  };
  const scriptVehicleExitPosition=(car:unknown,seat:'driver'|number)=>{
   if(car instanceof WorldBoat){
    const at=car.exitFoot()??car.exitOverboard();
    return at&&toNative(at);
   }
   let at:{x:number;y:number;z:number}|undefined;
   if(isScriptCar(car)){
    const local=carEntry.seatDoorPoint(car,seat);
    if(local)at=car.worldPoint(local);
   }else if(isScriptBike(car)){
    const saddle=car.seat(),side=seat==='driver'?'left':'right';
    if(saddle)at=bikeMount.worldPoint(car,bikeMount.sidePoint(car,side)??{...saddle,x:saddle.x+(side==='left'?-1:1)});
   }
   if(at)return {x:at.x,y:-at.z,z:pedestrians?.groundUnder(at.x,at.z,at.y+2)??at.y};
  };
  const seatedGroupFollower=(handle:number)=>{
   for(const group of mission?.groups.values()??[])if(group.isMember(handle)&&!group.isLeader(handle))return true;
   return false;
  };
  const populationSeatIsGroupFollower=(seat:PopulationScriptSeat)=>{
   const rider=borrowedPopulationSeats.get(seat)?.rider,handle=rider&&mission?.peds.handleOf(rider);
   return handle!==undefined&&seatedGroupFollower(handle);
  };
  const populationSeatForcedToDieInCar=(seat:PopulationScriptSeat)=>{
   const rider=borrowedPopulationSeats.get(seat)?.rider,handle=rider&&mission?.peds.handleOf(rider);
   return handle!==undefined&&mission?.forcesDeathInCar(handle)===true;
  };
  const recordRiderVehicleEvent=(rider:object|undefined,event:SeatedVehicleEvent)=>{
   const owner=mission,handle=rider&&owner?.peds.handleOf(rider);
   if(handle!==undefined)owner?.recordSeatedPedEvent(handle,event,EVENT_PRIORITY[event]);
  };
  const recordPopulationSeatVehicleEvent=(seat:PopulationScriptSeat,event:SeatedVehicleEvent)=>
   recordRiderVehicleEvent(borrowedPopulationSeats.get(seat)?.rider,event);
  const hitTrafficDriver=(car:ScriptCar,damage:number,weapon:number,piece:number,forceDeath:boolean,source:ShotCreator|NpcBulletShooter)=>{
   const creator=typeof source==='object'?'remote':source,rider=borrowedTrafficDrivers.get(car);
   const attacker=typeof source==='object'?source:undefined;
   const known=source==='ped'||!!attacker;
   if(rider&&(!physicalCanBeDamaged(rider.proofs,weapon)||bulletProofVestStops(rider,weapon,piece)||creator==='remote'&&weapon!==WEAPON.explosion&&
     (rider.invulnerable||attacker&&pedestrians?.sameScriptGroup?.(attacker.damageSource??attacker,rider))))return;
   const state=traffic?.scriptDriverInSeat(car),wasAlive=!!state&&state.health>0;
   const respond=known&&car.inActiveRange()?()=>respondToTrafficDriverDamage(car,weapon,attacker,false):undefined;
   const hit=traffic?.driverShot(car,damage,forceDeath,creator,weapon,respond);
   if(!hit||!wasAlive)return hit;
   if(rider){
    rider.lastWeaponDamage=weapon;
    if(attacker)rider.lastDamagedBy={ped:attacker.damageSource??attacker};
    else if(creator!=='remote')rider.lastDamagedBy={player:true};
   }
   if(known)recordSeatedDamageWitnesses(car,weapon,piece,attacker,'driver');
   return hit;
  };
  const hitAmbientCrew=(target:SeatedTarget<SeatedVehicle>,damage:number,weapon:number,piece:number,forceDeath:boolean,source:ShotCreator|NpcBulletShooter)=>{
   const creator=typeof source==='object'?'remote':source,{car,seat}=target;
   if(!isScriptCar(car))return;
   let live=false;
   const onLiveHit=()=>{live=true;};
   const hit=target.kind==='police'?police?.crewShot(car,seat,damage,weapon,forceDeath,creator,onLiveHit)
    :target.kind==='driveby'?driveby?.crewShot(car,seat,damage,forceDeath,creator,weapon,onLiveHit)
    :emergency?.crewShot(car,seat,damage,weapon,forceDeath,creator,onLiveHit);
   if(live&&hit&&(!target.activeDriveBy||hit==='killed')&&(source==='ped'||typeof source==='object'))
    recordSeatedDamageWitnesses(car,weapon,piece,typeof source==='object'?source:undefined,seat===0?'driver':seat-1);
   return hit;
  };
  const hitStreetPassenger=(target:SeatedTarget<SeatedVehicle>,damage:number,weapon:number,piece:number,forceDeath:boolean,source:ShotCreator|NpcBulletShooter)=>{
   const {car,seat}=target;
   if(!isScriptCar(car))return;
   const creator=typeof source==='object'?'remote':source;
   const hit=carEntry.passengerShot(car,seat,damage,creator!=='remote',forceDeath,{weapon,piece,creator});
   if(hit&&(!target.activeDriveBy||hit==='killed')&&(source==='ped'||typeof source==='object'))
    recordSeatedDamageWitnesses(car,weapon,piece,typeof source==='object'?source:undefined,seat-1);
   return hit;
  };
  const hitMotorcyclist=(target:SeatedTarget<SeatedVehicle>,damage:number,weapon:number,piece:number,forceDeath:boolean,source:ShotCreator|NpcBulletShooter)=>{
   const {car}=target;
   if(!isScriptBike(car))return;
   const attacker=typeof source==='object'?source:undefined;
   const creator=typeof source==='object'?'remote':source;
   return traffic?.motorcyclistShot(car,damage,weapon,creator,forceDeath,attacker&&(attacker.damageSource??attacker),hit=>{
    if((attacker||source==='ped')&&(!target.activeDriveBy||hit==='killed'))recordSeatedDamageWitnesses(car,weapon,piece,attacker,'driver');
   });
  };
  const hitScriptRider=(creator:ShotCreator|NpcBulletShooter,...hit:Parameters<typeof scriptRiderShot>)=>{
   const [state,,weapon]=hit,rider=asRider(state),alive=state.health>0,driveBy=!!rider?.driveBy;
   const result=scriptRiderShot(...hit);
   if(alive&&result&&(!driveBy||result==='killed')){
    recordRiderVehicleEvent(state,EVENT.damage);
    if(rider&&(creator==='ped'||typeof creator==='object')){
     const owner=mission,handle=owner?.peds.handleOf(rider),ride=handle===undefined?undefined:owner?.peds.rideOf(handle);
     if(ride&&!ride.offset)recordSeatedDamageWitnesses(rider.car,weapon,hit[5]?.piece,creator==='ped'?undefined:creator,ride.seat);
    }
   }
   return result;
  };
  const seatedWitnessExits=new WeakMap<ScriptRider,ScriptCarTaskHandle>();
  const witnessThreatPosition=(attacker?:NpcBulletShooter)=>{
   if(!attacker){const car=playerRide();return car?{...car.body.translation()}:{...sim.player.position,y:sim.player.position.y+.9};}
   const source=attacker.damageSource??attacker,rider=asRider(source);
   if(rider&&!rider.gone&&rider.health>0&&!rider.car.disposed)return {...rider.car.body.translation()};
   const foot=pedestrians?.scanPeds.find(p=>p===source&&p.health>0);
   if(foot)return {...foot.body.translation()};
   return attacker.mountedPosition?.();
  };
  const witnessPursuitTarget=(owner:typeof mission,crowd:WorldPedestrians,attacker?:NpcBulletShooter)=>{
   const shooter=attacker?.damageSource??attacker,handle=owner?.peds.damageSourceHandle(shooter);
   return ()=>{
    if(!attacker){
     if(sim.player.health<=0)return;
     const point=driveScanWorld.ped('player')?.position;
     if(point)return {x:point.x,y:point.z,z:-point.y};
     return;
    }
    const entity=handle===undefined?shooter:owner?.peds.entity(handle),rider=asRider(entity);
    if(rider&&!rider.gone&&rider.health>0){
     const point=riderPedOrigin(rider);
     if(point)return {x:point.x,y:point.z,z:-point.y};
    }
    const ped=crowd.scanPeds.find(p=>p===entity&&p.health>0);
    if(ped)return {...ped.body.translation()};
    return attacker.mountedPosition?.();
   };
  };
  const seatedFootFlee=(task:number)=>task===TASK.fleeEntity||task===TASK.smartFleeEntity;
  const seatedCarPursuit=(task:number)=>task===TASK.carDriveMissionKillPed||task===TASK.carDriveMissionFleeScene;
  const pursueSeatedAttacker=(car:ScriptCar,active:()=>boolean,owner:typeof mission,crowd:WorldPedestrians,attacker?:NpcBulletShooter)=>
   scriptCars.pursuePedByCar(car,active,witnessPursuitTarget(owner,crowd,attacker),()=>policeCruiseSpeed(law.level,car.assets.handling.maxFlatVelocity,Math.random));
  const seatedDamageAllowed=(witness:ScriptRider|undefined,weapon:number,piece:number|undefined,attacker?:NpcBulletShooter)=>
   physicalCanBeDamaged(witness?.proofs,weapon)&&(!witness||!bulletProofVestStops(witness,weapon,piece))&&(!attacker||weapon===WEAPON.explosion||
    (!witness?.invulnerable&&(!witness||!pedestrians?.sameScriptGroup?.(attacker.damageSource??attacker,witness))));
  const respondToTrafficDriverDamage=(car:ScriptCar,weapon:number,attacker:NpcBulletShooter|undefined,copied:boolean,piece?:number)=>{
   const driver=traffic?.damageResponseDriver(car),owner=mission,crowd=pedestrians;
   if(!driver||!crowd)return;
   const rider=borrowedTrafficDrivers.get(car),stats=crowd.pedModelStats(occupants.driverModel(car));
   const slot=rider?.decisionMaker??driver.escapeDriver?.decisionMaker??stats?.decisionMaker;
   if(slot===undefined||copied&&!seatedDamageAllowed(rider,weapon,piece,attacker))return rider;
   const task=makeDecision(owner?.decisionMaker(slot)??crowd.defaultDecisionMaker(slot),EVENT.damage,
    crowd.seatedDamageRelationship(rider??{pedType:driver.escapeDriver?.pedType??stats?.pedType},attacker),true,Math.random);
   if(copied&&task!==TASK.none)recordRiderVehicleEvent(rider,EVENT.damage);
   const handle=rider&&owner?.peds.handleOf(rider),wanted=rider?.wantedByPolice??driver.escapeDriver?.wantedByPolice;
   const notScripted=()=>handle===undefined||owner===mission&&!owner?.hasActiveScriptTask(handle);
   if(!driver.canRespond||!notScripted())return rider;
   const source=()=>witnessThreatPosition(attacker);
   const footFlee=seatedFootFlee(task);
   const copThreat=!!wanted&&pedTypeName(attacker??{})==='COP';
   // Unarmed ambient drivers cannot take KillPedOnFoot against an armed attacker.
   const unsuitableKill=task===TASK.killPedOnFoot&&!driver.escapeDriver?.weapon&&isInstantHitGun(weapon);
   const carFlee=task===TASK.fleeAnyMeans||(footFlee||unsuitableKill)&&copThreat;
   const carPursuit=seatedCarPursuit(task);
   if(carPursuit||carFlee||unsuitableKill){
    if(scriptCars.mission(car)===undefined&&car.inActiveRange()){
     const active=()=>driver.active()&&notScripted()&&car.inActiveRange();
     const fleeActive=()=>active()&&!!source();
     const started=carPursuit?pursueSeatedAttacker(car,active,owner,crowd,attacker)
      :carFlee?!!source()&&scriptCars.fleeByCar(car,fleeActive):scriptCars.fleeSceneByCar(car,active);
     if(started)driver.yieldDriving(()=>scriptCars.driving(car));
    }
   }else if(footFlee){
    const from=source();
    if(from)fleeTrafficCar(car,60,from,source);
   }
   return rider;
  };
  const recordSeatedDamageWitnesses=(car:unknown,weapon:number,piece:number|undefined,attacker:NpcBulletShooter|undefined,victimSeat:'driver'|number)=>{
   const owner=mission,crowd=pedestrians;
   if(!crowd||weapon===WEAPON.drowning)return;
   const source=()=>witnessThreatPosition(attacker);
   // A vehicle-occupant clone starts without a task and does not apply the original wound.
   const decide=(slot:number,witness:{pedType?:string})=>makeDecision(owner?.decisionMaker(slot)??crowd.defaultDecisionMaker(slot),
    EVENT.damage,crowd.seatedDamageRelationship(witness,attacker),true,Math.random);
   const trafficWitness=victimSeat!=='driver'&&isScriptCar(car)?respondToTrafficDriverDamage(car,weapon,attacker,true,piece):undefined;
   if(victimSeat!==0&&isScriptCar(car)){
    const passenger=driveby?.frontPassengerOf(car);
    if(passenger&&!passenger.dead&&passenger.vitals.health>0&&seatedFootFlee(decide(0,{pedType:`GANG${passenger.gang+1}`}))&&source()){
     driveby?.fleePassenger(car,ped=>crowd.startSeatedWitnessFlee(ped,source));
    }
   }
   const vehicle=owner?.vehicles.handleOf(car);
   if(!owner||vehicle===undefined)return;
   for(const other of owner.peds.ridersOf(vehicle)){
    const ride=owner.peds.rideOf(other);
    if(!ride||ride.offset||ride.seat===victimSeat)continue;
    const witness=asRider(owner.peds.entity(other));
    if(!witness||witness===trafficWitness||witness.gone||witness.health<=0||!seatedDamageAllowed(witness,weapon,piece,attacker))continue;
    const slot=witness.decisionMaker??witness.modelDecisionMaker??crowd.pedModelStats(witness.model)?.decisionMaker;
    if(slot===undefined)continue;
    const task=decide(slot,witness);
    if(task===TASK.none)continue;
    recordRiderVehicleEvent(witness,EVENT.damage);
    const footFlee=seatedFootFlee(task);
    const carFlee=task===TASK.fleeAnyMeans||footFlee&&witness.wantedByPolice&&pedTypeName(attacker??{})==='COP';
    const carPursuit=seatedCarPursuit(task);
    if(!footFlee&&!carFlee&&!carPursuit)continue;
    if(witness.populationSeat||witness.exitingSeat||witness.driveBy||witness.car.wrecked||witness.car.onFire
     ||owner.hasActiveScriptTask(other)||seatedWitnessExits.get(witness)?.running())continue;
    const stillSeated=()=>owner.peds.entity(other)===witness&&owner.peds.rideOf(other)===ride&&witness.health>0&&!owner.hasActiveScriptTask(other);
    const car:unknown=witness.car;
    if(!isScriptCar(car)){
     if(carFlee||carPursuit||!isScriptBike(car)||ride.seat==='driver'||!bikeCanStepOut(car.body.linvel(),car.body.angvel())||!source())continue;
     // SmartFleePoint's LeaveAnyCar requests the left exit; try that side first, with clearance.
     const at=car.exitFoot();
     if(!at)continue;
     owner.beginScriptOccupantExit(other,witness);
     owner.peds.detachFromCar(other,toNative(at),entity=>{
      const ped=onFoot(entity);
      if(ped&&ped.health>0)crowd.startSeatedWitnessFlee(ped,source);
     },witness.model);
     continue;
    }
    if(carFlee||carPursuit){
     const driver=scriptRiderInSeat(car,'driver'),driverHandle=driver&&owner.peds.handleOf(driver);
     if(car.occupied||car.wrecked||!driver||driver.exitingSeat||driver.populationSeat||driver.health<=0||driverHandle===undefined||owner.hasActiveScriptTask(driverHandle))continue;
     const active=()=>owner===mission&&stillSeated()&&!witness.exitingSeat&&!car.occupied&&!car.wrecked&&!car.onFire
      &&driver.health>0&&!driver.exitingSeat&&!owner.hasActiveScriptTask(driverHandle)&&scriptRiderInSeat(car,'driver')===driver;
     if(carPursuit)pursueSeatedAttacker(car,active,owner,crowd,attacker);
     else if(source())scriptCars.fleeByCar(car,()=>active()&&!!source());
     continue;
    }
    if(!source())continue;
    // SmartFleePoint first leaves the car, then starts its foot wander away from the live attacker.
    const exit=animateScriptOccupantExit(witness.car,witness,ride.seat,stillSeated,ped=>crowd.startSeatedWitnessFlee(ped,source));
    if(exit)seatedWitnessExits.set(witness,exit);
   }
  };
  const burningVehicleResponse=(slot:number|undefined)=>{
   if(slot===undefined)return TASK.none;
   const decision=mission?.decisionMaker(slot)??pedestrians?.defaultDecisionMaker(slot);
   return makeDecision(decision,EVENT.vehicleOnFire,RELATIONSHIP.neutral,true,Math.random);
  };
  const evacuateScriptOccupants=(car:WorldBoat|ScriptCar)=>{
   const owner=mission,crowd=pedestrians;
   const vehicle=owner?.vehicles.handleOf(car);
   if(!owner||!crowd||vehicle===undefined)return;
   for(const handle of owner.peds.ridersOf(vehicle)){
    const ride=owner.peds.rideOf(handle),rider=asRider(owner.peds.entity(handle));
    if(!ride||ride.offset||!rider||rider.gone||rider.exitingSeat||rider.health<=0||rider.populationSeat)continue;
    if(ride.seat==='driver'&&car.occupied)continue;
    if(seatedGroupFollower(handle))continue;
    const response=burningVehicleResponse(rider.decisionMaker??rider.modelDecisionMaker);
    if(response===TASK.none)continue;
    owner.recordSeatedPedEvent(handle,EVENT.vehicleOnFire,EVENT_PRIORITY[EVENT.vehicleOnFire]);
    if(car.wrecked||car.health<=0){
     rider.health=0;
     prepareScriptRiderDeath(rider,true);
     continue;
    }
    if(response!==TASK.leaveCarAndFlee)continue;
    const at=scriptVehicleExitPosition(car,ride.seat);
    if(!at)continue;
    owner.beginScriptOccupantExit(handle,rider);
    const flee=(ped:Pedestrian)=>{
     ped.lastVehicle=car;
     crowd.startVehicleFireFlee(ped,car);
    };
    if(isScriptCar(car)){
     if(ride.seat==='driver')scriptCars.clear(car);
     const stillSeated=()=>owner.peds.rideOf(handle)===ride&&owner.peds.entity(handle)===rider&&rider.health>0;
     if(animateScriptOccupantExit(car,rider,ride.seat,stillSeated,flee))continue;
     if(ride.seat==='driver')car.driverOut=true;
    }
    owner.peds.detachFromCar(handle,at,entity=>{
     const ped=onFoot(entity);
     if(ped)flee(ped);
    },rider.model);
   }
  };
  const prepareScriptRiderDeath=(rider:ScriptRider,fromVehicleFire=false)=>{
   const owner=mission,handle=owner?.peds.handleOf(rider),vehicle:unknown=rider.car;
   const ride=handle===undefined?undefined:owner?.peds.rideOf(handle);
   if(!owner||handle===undefined||!ride||rider.populationSeat||borrowedTrafficDrivers.get(rider.car)===rider)return;
   const automobile=isScriptCar(vehicle)||isScriptBike(vehicle)&&vehicle.quad;
   const driver=rider.seat==='driver';
   // VehicleOnFire selects an explosion-tagged Die task, which dispatches DieInCar with WEAPON_UNARMED.
   const plan=dieInCarPlan({forceInCar:owner.forcesDeathInCar(handle),explosion:!fromVehicleFire&&rider.lastWeaponDamage===WEAPON.explosion,
    drowning:rider.drowned===true,aircraft:vehicle instanceof WorldPlane,automobile,driver,canStepOut:scriptVehicleStill(vehicle)});
   rider.driveBy=undefined;rider.clip=undefined;rider.shuffle=undefined;
   if(plan==='seat'){rider.diedInSeat=true;rider.seatedDeathAt=gameTimeMs;return;}
   owner.beginScriptOccupantExit(handle,rider);
   rider.diedInSeat=false;
   rider.deathExit={at:gameTimeMs+(plan==='wait'?DIE_IN_CAR_OFFSET_MS:0)};
   if(plan==='wait'&&isScriptDrivable(vehicle)){
    scriptCars.cancelCarTask(vehicle);scriptCars.clear(vehicle);
    owner.runtime.world?.setVehicleCruiseSpeed?.(ride.vehicle,0);
    scriptCars.tempAction(vehicle,TEMPACT.handbrakeStraight,DIE_IN_CAR_OFFSET_MS/1000);
   }
  };
  const stepScriptRiderDeath=(rider:ScriptRider,death:NonNullable<ScriptRider['deathExit']>)=>{
   const owner=mission,handle=owner?.peds.handleOf(rider),{car}=rider;
   const ride=handle===undefined?undefined:owner?.peds.rideOf(handle);
   if(!owner||handle===undefined||!ride||rider.gone||car.disposed||car.wrecked||rider.health>0){
    death.task?.cancel();rider.deathExit=undefined;rider.diedInSeat=rider.health<=0;return;
   }
   if(death.task){
    if(!death.task.running()){rider.deathExit=undefined;rider.diedInSeat=true;}
    return;
   }
   if(gameTimeMs<death.at||rider.exitingSeat)return;
   // A mission driver leaves after the handbrake timeout even if there is residual motion.
   const task=animateScriptOccupantExit(car,rider,ride.seat,()=>owner.peds.rideOf(handle)===ride&&rider.health<=0);
   if(task){death.task=task;return;}
   const at=scriptVehicleExitPosition(car,ride.seat);
   rider.deathExit=undefined;rider.diedInSeat=true;
   if(at)owner.peds.detachFromCar(handle,at,undefined,rider.model);
  };
  const animateScriptOccupantShuffle=(car:unknown,ped:unknown,to:ScriptRider['seat'])=>{
   const rider=asRider(ped);
   if(!isScriptCar(car)||!rider||!scriptRiders.has(rider)||rider.car!==car||rider.offset||rider.exitingSeat||rider.health<=0||car.wrecked||car.disposed)return;
   // CTaskSimpleCarShuffle::ProcessPed (iOS 0x1003dfc78) uses anim 372 for every origin door.
   const slot=VEHICLE_ANIM.shuffleRear,selected=vehicleAnimation(car.animGroup,slot);
   if(!selected)return;
   const state:NonNullable<ScriptRider['shuffle']>={waiting:true},from=rider.seat;
   rider.shuffle=state;rider.driveBy=undefined;rider.clip=undefined;
   const start=(resolved:ReturnType<VehicleAnimationLibrary['slot']>)=>{
    if(resolved&&resolved.clip.duration>0){
     const root=resolved.clip.tracks.find(track=>track.boneId===0&&track.translations)?.translations;
     const last=Math.max(0,(root?.length??0)-3),reverse=from==='driver'||from===1;
     state.pose={clip:resolved.clip,key:resolved.key,started:gameTimeMs,reverse,
      from:shuffleAnchor(car,from,root,reverse?last:0),to:shuffleAnchor(car,to,root,reverse?0:last)};
    }
    state.waiting=false;
   };
   const loaded=carEntry.clips.slot(car.animGroup,slot);
   if(loaded)start(loaded);
   else void carEntry.clips.block(selected.file).then(()=>{if(rider.shuffle===state)start(carEntry.clips.slot(car.animGroup,slot));},()=>{state.waiting=false;});
   return {
    running:()=>rider.shuffle===state&&!rider.gone&&!rider.exitingSeat&&rider.health>0&&!car.disposed&&!car.wrecked&&
     (state.waiting||!!state.pose&&gameTimeMs-state.pose.started<Math.round(state.pose.clip.duration*1000)),
    cancel(){if(rider.shuffle===state)rider.shuffle=undefined;},
   };
  };
  const scriptVehicleDriverSeated=(car:ScriptCar)=>!car.occupied&&!car.driverOut&&
   (carEntry.driverSeated?.(car)??(driveby?.covers(car)||traffic?.hasDriver(car)||false));
  const reseatScriptOccupant=(ped:unknown,seat:ScriptRider['seat'])=>{
   const rider=asRider(ped);
   if(!rider||!scriptRiders.has(rider)||!isScriptCar(rider.car))return undefined;
   const {car}=rider;
   if(rider.offset||rider.exitingSeat||rider.gone||rider.health<=0||car.wrecked||car.disposed)return false;
   if(seat==='driver'?(car.occupied||car.driverLeaving||scriptVehicleDriverSeated(car)):
    (seat>=car.scriptPassengerCapacity||passengerSeatTaken(car,seat)||!!scriptRiderInSeat(car,seat)||(seat===0&&!!carEntry.frontPassengerOf?.(car))))return false;
   const oldKey=scriptRiderPoseKey(rider);
   if(rider.seat==='driver'){car.driverOut=true;car.autopilot=undefined;}
   rider.seat=seat;
   if(seat==='driver'){car.driverOut=false;car.driverDead=false;}
   occupants.changeKey(oldKey,scriptRiderPoseKey(rider));
   return true;
  };
  scriptCars.onParked=car=>{
   if(isScriptCar(car)&&!car.occupied)car.driverOut=true;
   mission?.leaveParkedVehicle(car,ped=>asRider(ped)?.model);
   if(playerPassenger?.car===car||carEntry.seated&&carEntry.car===car){
    playerTasks.give({kind:'leaveCar',immediately:false},playerTaskBody());
   }else if(isScriptBike(car)&&car.occupied)car.interact();
  };
  carEntry.driverOf=car=>{
   const driver:import('./simulation/CarEntry').LeavingDriver|undefined=scriptOccupantExit(car,'driver')??police?.driverOf(car)??emergency?.driverOf(car)??driveby?.driverOf(car)??traffic?.driverOf(car);
   const borrowed=driver?.populationSeat?borrowedPopulationSeats.get(driver.populationSeat)?.rider:borrowedTrafficDrivers.get(car);
   return driver&&borrowed?.cantBeDraggedOut?{...driver,cantBeDraggedOut:true}:driver;
  };
  // A unit's car has a driver only while he is in his seat; its front passenger is dragged out by the passenger's
  // door, and the crew CJ leaves aboard get out.
  carEntry.driverSeated=car=>scriptRiderInSeat(car,'driver')?true:police?.driverSeated(car)??emergency?.driverSeated(car);
  carEntry.frontPassengerOf=car=>{
   const passenger:import('./simulation/CarEntry').LeavingDriver|undefined=scriptOccupantExit(car,0)??police?.frontPassengerOf(car)??emergency?.frontPassengerOf(car)??driveby?.frontPassengerOf(car);
   return passenger?.populationSeat&&borrowedPopulationSeats.get(passenger.populationSeat)?.rider.cantBeDraggedOut?{...passenger,cantBeDraggedOut:true}:passenger;
  };
  carEntry.onPassengerDragged=car=>{police?.dragPassenger(car);emergency?.dragPassenger(car);driveby?.dragPassenger(car);};
  const exitedGangShooters=new WeakMap<object,()=>{x:number;y:number;z:number}|undefined>();
  const bindGangShooterExit=(source:object|undefined,position:{x:number;y:number;z:number})=>{
   if(!source)return;
   exitedGangShooters.set(source,()=>position);
   return (ped:Pedestrian|undefined)=>{
    if(ped)exitedGangShooters.set(source,()=>ped.health>0&&pedestrians?.hasPed(ped)?ped.body.translation():undefined);
    else exitedGangShooters.delete(source);
   };
  };
  carEntry.onGotIn=car=>{police?.crewLeave(car);emergency?.crewLeave(car);
   // A drive-by shooter has no exit of his own: the entry plays it, after ComputePedEnteredVehicleResponse's 300 to
   // 600 ms as the crews wait, and he stands up a gang member by the door.
   const shooter=driveby?.crewLeave(car);
   if(shooter)carEntry.evictPassenger(car,shooter,(position,heading)=>{
    const settled=bindGangShooterExit(shooter.damageSource,position);
    if(!pedestrians?.spawnJacked(shooter.model,position,heading,shooter.gang,{position:()=>car.car.body.translation()},false,undefined,undefined,shooter.vitals,settled))settled?.(undefined);
   },pedEnteredVehicleLeaveDelay(Math.floor(Math.random()*65536)));};
  carEntry.onDriverOut=(car,position,heading,lying,who,seat=0)=>{law.registerCrime(CRIME.carSteal,`car:${car.car.body.handle}`);const model=who?.model??occupants.driverModel(car),release=()=>carEntry.releaseDragged(car,seat);
   if(who?.scriptExit?.place(position,heading,lying,release))return;
   if(!seat&&car.driverDead||who?.dead){
    if(!seat)car.driverDead=false;
    const corpse={armour:who?.vitals?.armour??who?.officer?.vitals?.armour,accounted:who?.deathAccounted};
    if(who?.populationSeat)spawnPopulationCorpse(who.populationSeat,who.populationSeat.model,position,heading,car.wrecked,corpse,who.gang);
    else if(seat)pedestrians?.spawnDead(model,position,heading,who?.gang,false,car.wrecked,corpse);
    else spawnTrafficDriverOnFoot(car,position,settled=>pedestrians?.spawnDead(model,position,heading,who?.gang,false,car.wrecked,corpse,settled));
    release();return;
   }
   // A cop dragged out of his car gets up a cop, armed, and goes on as any officer on foot (CCopPed).
   if(who?.officer&&typeof model==='string'&&pedestrians){void spawnPoliceOfficer(who.populationSeat,model,who.officer.weapon,position,heading,undefined,who.officer.accuracy,lying,who.officer.vitals,undefined,car).catch(()=>false).finally(release);return;}
   const spawn=(settled?:(ped:Pedestrian|undefined)=>void)=>pedestrians?.spawnJacked(model,position,heading,who?.gang,{position:()=>{const t=car.car.body.translation();return {x:t.x,y:t.y,z:t.z};}},VEHICLE_ANIM_GROUP_TABLES[car.animGroup.id]?.file==='coach',lying,release,who?.vitals,settled);
   if(who?.populationSeat){
    void spawnPopulationFromSeat(who.populationSeat,position,()=>new Promise(resolve=>{if(!spawn(resolve))resolve(undefined);})).finally(release);
    return;
   }
   const settled=seat?bindGangShooterExit(who?.damageSource,position):undefined;
   if(!(seat?spawn(settled):spawnTrafficDriverOnFoot(car,position,spawn))){settled?.(undefined);release();}
  };
  carEntry.onPopulationExit=beginPopulationSeatExit;
  carEntry.onJackStart=(car,who)=>pedestrians?.prefetchModel(who?.model??occupants.driverModel(car));
  const law=new WantedSystem(),wantedHud=new WantedHud(hud.element);
  // CGameLogic::Update drives the wasted and busted sequences over the native
  // CRestart tables; the simulation's own timer only releases the seat.
  const nativeRestart=new NativeRestart(),gameLogic=new NativeGameLogic(nativeRestart),cameraFade=new ScmCameraFade();
  sim.externalDeathRecovery=true;
  let arrested=false,gameTimeMs=0,previousGameTimeMs=0,gameTimeExact=0,gameFrameCounter=0,bumperGameTime=0;
  /** The script stop last reported to the player. */
  let scriptStopReported:unknown;
  /** Game time spent showing key hints outside scripted scenes. */
  let hintPlayMs=0;
  /** The script messages last handed to the HUD, by label and creation time. */
  const shownScript={brief:'',big:['','','','','','',''],help:'',helpRevision:0};
  // CHud::DrawScriptText's two passes: the script's DISPLAY_TEXT lines and boxes under and over the screen fade.
  const scriptText=new ScriptTextLayer(hud.element.querySelector('.screen-fade')!,hud.element.querySelector('.screen-fade')!);
  let nativeScriptSpriteError:string|undefined;
  hud.messageClock=()=>gameTimeMs;
  // CGarages::TriggerMessage for 5 s (the garages' own line; a world without a script gets the prompt line instead).
  const GARAGE_MESSAGE_FALLBACK:Record<string,string>={TAG_ONE:'Tags sprayed~n~~1~ out of ~1~',TAG_ALL:'All tags sprayed!',HO_ONE:'Horseshoes ~1~ out of ~1~',HO_ALL:'All horseshoes found!',OY_ONE:'Oysters ~1~ out of ~1~',OY_ALL:'All oysters found!',SN_ONE:'Snapshots ~1~ out of ~1~',SN_ALL:'All snapshots found!'};
  const garageMessageText=(id:string,n1:number,n2:number)=>{const raw=gxtText(id,GARAGE_MESSAGE_FALLBACK[id]??id);return gxtHudText(n1<0?(n2<0?raw:insertNumbers(raw,n2)):insertNumbers(raw,n1,n2));};
  const triggerGarageMessage=(id:string,n1:number,n2:number)=>{const g=mission?.runtime.game.garageMessage;if(g)g.trigger(id,n1,5000,n2,gameTimeMs);else hud.message(garageMessageText(id,n1,n2),5000);};
  /** The player's CTaskSimpleDuck move command. */
  const duck=new NativeDuckMove();
  /** Cars that struck CJ on foot, for the dev state. */
  /** `hurtBy` keeps the kind of the last contact that hurt CJ; a harmless one (a look back) can follow within a frame. */
  const playerCarHits={contacts:0,hurt:0,last:'none',hurtBy:'none'};
  /** The player's pad as his car reads it, and the horn button's last state. */
  const NO_AIRCRAFT_PAD={throttle:0,pitch:0,roll:0,rudder:0,brake:false} as const;
  const NO_CAR_PAD:WorldCarPad={carGun:false,looking:false,hornJustDown:false};let carPad=NO_CAR_PAD,hornHeldLast=false,remoteGunWasDown=false;
  /** The model of the vehicle the player is in, and of the one whose radio is on. */
  let radioDriven:object|undefined,radioModel:number|undefined;
  const weapons=new WeaponSystem(sim,()=>pedestrians,()=>fleet);
  weapons.npcSeatedShot=scriptDriveByWorld.seatedShot;
  weapons.instantHitIgnoredBody=()=>{
    const seat=(playerPassenger?.car??(worldCar?.occupied?worldCar:undefined)??fleet?.occupiedBike??fleet?.occupiedBoat??fleet?.occupiedPlane) as {pedTargetable?:boolean}|undefined;
    const vehicle=instantHitIgnoredVehicle(!!seat,seat,playerAttached?.car as {pedTargetable?:boolean}|undefined),body=vehicle&&attachedBody(vehicle);
    return body?.isValid()?body:undefined;
  };
  weapons.scriptParachute=()=>!!mission;
  sim.taxiBoost=()=>!!mission?.runtime.game.cheats.isActive(CHEAT_ALL_TAXIS_NITRO);
  sim.neverTired=()=>!!mission?.runtime.game.playerInfo.doesNotGetTired;
  sim.indoors=()=>render.lighting.area!==0;
  sim.canSeparateCar=handle=>{
    const car=fleet?.carByBody(handle);
    return !!car&&!car.frozen&&!car.occupied&&car.recordingSlot<0;
  };
  // CPlayerInfo::m_bFastReload, which SET_PLAYER_FAST_RELOAD sets on the script's player info.
  weapons.inventory.fastReload=()=>!!mission?.runtime.game.playerInfo.fastReload;
  // CStats::GetPercentageProgress: STAT_PROGRESS_MADE over a constant 187, whatever SET_PROGRESS_TOTAL said.
  weapons.inventory.fullCompletion=()=>{const g=mission?.runtime.game;return !!g&&g.stats.get(STAT_PROGRESS_MADE)/187*100>=100;};
  carDamageHost.fullCompletion=weapons.inventory.fullCompletion;carDamageHost.headScriptName=()=>mission?.runtime.headName;carDamageHost.addPropertyDamage=dollars=>mission?.runtime.game.stats.increment(STAT_COST_OF_PROPERTY_DAMAGED,dollars);
  // SET_RAILTRACK_RESISTANCE_MULT's multiplier on CVehicle::ms_fRailTrackResistance.
  railTrackResistance.multiplier=()=>mission?.runtime.game.railTrackResistanceMultiplier??1;
  let progressStorage: Storage | undefined;
  // A workshop walk test has its own player state and no persistent save.
  if (walkDemo) {
    try { progressStorage = localStorage; } catch { /* The game can run without browser storage. */ }
  }
  // Start a fresh session without loading the existing checkpoint. The flag is only for this launch.
  const launchUrl=new URL(location.href),freshGame=launchUrl.searchParams.has('new-game');
  const loadSlot=campaign&&!freshGame?readCheckpointSlot(launchUrl.searchParams.get('load-slot')):undefined;
  if(freshGame||loadSlot!==undefined){
    launchUrl.searchParams.delete('new-game');launchUrl.searchParams.delete('load-slot');history.replaceState(history.state,'',launchUrl.href);
  }
  // Opening the title never resumes slot 1 implicitly. The title's clean
  // session can enter the prologue without downloading the whole page again.
  await party.waitForInitialJoin();
  let sessionLoadSlot=loadSlot;
  if(!freshGame&&sessionLoadSlot===undefined&&party.isJoined&&!party.isHost){
    try{if(progressStorage?.getItem(PROGRESSION_SHARED_KEY))sessionLoadSlot=9;}catch{/* A blocked store keeps the clean start. */}
  }
  const progression=new Progression(weapons.inventory,sim,progressStorage,freshGame||campaign&&sessionLoadSlot===undefined,campaign,sessionLoadSlot,()=>party.isHost);
  progressionRef.current=progression;
  progression.onSaved=(record,slot)=>{
    if(!party.isHost)return;
    const shared=progression.shareSavedCheckpoint(record,slot);
    if(shared)party.publishSharedSave(shared);
  };
  function restorePropertyProgress(script?:NonNullable<typeof mission>){
    if(!progression.ownedProperties.size&&!progression.propertyOffers.size)return;
    const runtime=script?.runtime,space=runtime?.scriptSpace;
    const globals=space&&new DataView(space.buffer,space.byteOffset,space.byteLength);
    let spent=0;
    for(const access of propertyAccess){
      const price=progression.ownedProperties.get(access.key);
      const owned=price!==undefined;
      const graduation=flightSchoolLayout?.graduation;
      const airstrip=owned&&graduation&&access.offer?.progressGlobal===graduation.stageGlobal;
      const stage=progression.propertyOffers.get(access.key)??(airstrip?graduation.firstStage-1:undefined);
      if(!owned&&stage===undefined)continue;
      if(owned){spent+=price;entryExits?.applyScript(access.entrances);}
      if(!runtime)continue;
      const address=access.offer?.progressGlobal;
      if(globals&&address!==undefined&&stage!==undefined&&globals.getInt32(address,true)<stage)globals.setInt32(address,stage,true);
      runtime.game.radar.restorePropertyBlip(access.key,owned);
      if(owned)for(const name of access.garages)runtime.game.garages.activate(name);
      const thread=owned?access.followUp:access.offer;
      if(thread&&!runtime.hasNamedThread(thread.name))runtime.start(thread.offset);
    }
    runtime?.game.stats.set(STAT_MONEY_SPENT_ON_PROPERTY,spent);
  }
  // Keep the launch checkpoint distinct from any save written later in this session.
  const checkpoint=walkDemo&&progression.savedLocation?{
    location:progression.savedLocation,terrain:undefined as boolean|undefined,startedAt:undefined as number|undefined,
    buildingSwaps:progression.savedBuildingSwaps,
    scriptsUnavailable:false,
  }:undefined;
  let checkpointTitlePending=!!checkpoint;
  // An autosave can restore inventory before a checkpoint exists. That launch
  // still plays the opening, but its initial player cleanup must honor the save.
  let openingLoadoutRestored = walkDemo && !checkpoint && progression.hadSave && weapons.inventory.owned.size > 1;
  const loadingCheckpoint=()=>checkpoint?.startedAt!==undefined;
  weapons.onHit=id=>progression.hit(id);
  // The frontend's mouse options (Controls): the sensitivity slider and vertical inversion, kept between sessions.
  const mouseSettings=readMouseSettings();
  // On a touch screen the drag's vertical look follows the touch settings' Invert look; the mouse's is hidden there.
  const touchScreen=wantsTouchControls();let touchSettings=readTouchSettings();
  const desktopPreset=!touchScreen&&!navigator.webdriver?devicePreset(navigator as Navigator&{deviceMemory?:number}):undefined;
  // A phone that says it is weak starts at the port's preset for one (devicePreset), before its first frame; the measured
  // play (AutoQuality) may still step it down. Settings the player chose stay.
  if(touchScreen&&!touchSettings.qualityChosen&&touchSettings.effects==='high'&&!navigator.webdriver){
   const start=devicePreset(navigator as Navigator&{deviceMemory?:number});
   if(start){touchSettings={...touchSettings,...QUALITY_PRESETS[start],qualityChosen:start==='low',wheelMeasured:start==='low',flightMeasured:start==='low'};saveTouchSettings(touchSettings);}
  }
  // The touch settings' Visual effects set the FX quality (the port's MOB_VS); elsewhere the game runs at high.
  // and its Draw distance TheCamera's LOD distance multiplier (the port's MOB_DD); elsewhere the game draws at its default.
  // A touch screen draws a building's alpha in one pass, as the mobile ports' shaders do (setBuildingDualPass).
  setBuildingDualPass(!touchScreen);
  const applyVisualEffects=()=>{
   const preset=desktopPreset?QUALITY_PRESETS[desktopPreset]:undefined;
   const effects=touchScreen?touchSettings.effects:preset?.effects??'high';
   const distance=touchScreen?touchSettings.drawDistance:preset?.drawDistance??DRAW_DISTANCE_DEFAULT;
   setFxQuality(effects);setDrawDistance(distance);setViewDistance(effects==='low',distance);
   CAR_REFLECTIONS.value=touchScreen?touchSettings.carReflections:preset?.carReflections??true;
   setRealTimeShadows(touchScreen?touchSettings.shadows:preset?.shadows??true);
  };applyVisualEffects();
  const lookInverted=()=>touchScreen?touchSettings.invertLook:mouseSettings.invertY;
  const applyMouseSettings=()=>{render.mouseYawScale=mouseYawScale(mouseSettings);render.mouseYSign=lookInverted()?-1:1;};applyMouseSettings();
  {const sens=hud.element.querySelector<HTMLInputElement>('#mouse-sens')!,invert=hud.element.querySelector<HTMLInputElement>('#mouse-invert')!;
   sens.min=String(MOUSE_ACCEL_MIN);sens.max=String(MOUSE_ACCEL_MAX);sens.step=String(MOUSE_ACCEL_STEP);sens.value=String(mouseSettings.accel);invert.checked=mouseSettings.invertY;
   sens.oninput=()=>{Object.assign(mouseSettings,parseMouseSettings({...mouseSettings,accel:Number(sens.value)}));applyMouseSettings();saveMouseSettings(mouseSettings);};
   invert.onchange=()=>{mouseSettings.invertY=invert.checked;applyMouseSettings();saveMouseSettings(mouseSettings);};}
  progression.onSaveFailed=reason=>hud.message(reason==='conflict'?'The saved game changed in another tab. Reload to continue.':'Progress could not be saved: browser storage is full or blocked.',8000);
  const saveProgress=()=>{if(started&&!loadingCheckpoint()&&progression.canAutosave)progression.save();};
  const saveDialog=hud.element.querySelector<HTMLDialogElement>('.checkpoint-menu')!;
  const saveButton=saveDialog.querySelector<HTMLButtonElement>('[data-checkpoint-save]')!;
  const cancelSaveButton=saveDialog.querySelector<HTMLButtonElement>('[data-checkpoint-cancel]')!;
  const saveBack=saveDialog.querySelector<HTMLButtonElement>('[data-checkpoint-back]')!;
  const saveSlots=saveDialog.querySelector<HTMLElement>('[data-checkpoint-slots]')!;
  const saveDescription=saveDialog.querySelector<HTMLElement>('.checkpoint-description')!;
  const saveStoryLimit=saveDialog.querySelector<HTMLElement>('[data-checkpoint-story-limit]')!;
  const saveError=saveDialog.querySelector<HTMLElement>('.checkpoint-error')!;
  function renderCheckpointSlots(list:HTMLElement,slots:readonly CheckpointSlot[],allowEmpty:boolean,select:(slot:CheckpointSlot)=>void,disabled:(slot:CheckpointSlot)=>boolean=()=>false){
    list.replaceChildren(...slots.map(slot=>{
      const button=document.createElement('button'),status=document.createElement('small');
      const occupancy=slot.occupied?'Saved game':'Empty';
      const label=slot.shared?'Shared room save':`Slot ${slot.number}`;
      button.type='button';button.textContent=label;status.textContent=slot.mission??occupancy;
      button.setAttribute('aria-label',`${label} ${occupancy}`);
      if(slot.mission)button.setAttribute('aria-description',slot.mission);
      button.append(status);button.disabled=(!allowEmpty&&!slot.occupied)||disabled(slot);button.onclick=()=>select(slot);
      return button;
    }));
  }
  const storyCheckpointUnavailable=(runtime:NonNullable<typeof mission>['runtime']|undefined)=>
    progression.savedLocation?.storyUnavailable===true||!!runtime&&hasIntroStoryProgress(runtime);
  function writeCheckpoint(point:ScmSavePoint|undefined,scripted:boolean,slot?:CheckpointSlot){
    const effects=nativeSaveEffects({health:sim.player.health,maxHealth:mission?.runtime.game.playerInfo.maxHealth??100,timeMinutes:sim.timeMinutes,sprintCapacity:sim.playerSprintCapacity()});
    const {timeMinutes,weekDay,days}=sim.previewPassTime(effects.passedMinutes);
    const at=sim.player.position,[x,y,z]=point?.respawn??[at.x,-at.z,at.y];
    const heading=point?(point.heading*Math.PI/180+Math.PI)%(Math.PI*2):sim.player.heading;
    const area=render.lighting.area,enexStack=area>0&&entryExits?entryExits.stack.map(e=>entryExits!.pool.indexOf(e)).filter(i=>i>=0):undefined;
    const runtime=mission?.runtime,intro=runtime&&captureIntroCheckpoint(runtime,scripted,gangWars?.timeTillNextAttack);
    const location={x,y,z,heading,timeMinutes,weekDay,calendar:runtime?.game.clock.previewCalendar(timeMinutes,weekDay),armour:sim.player.armour,...(area>0?{area,enexStack,enexLinks:entryExits?.saveStackLinks()}:{}),
      ...(walkDemo?{weather:weather.saveCheckpoint(gameTimeMs),extraColour:{...localLighting.extraColour},
        shopping:runtime&&startupStatsBound?captureShoppingCheckpoint(runtime.game):checkpoint?.location.shopping,
        intro,storyUnavailable:!intro&&storyCheckpointUnavailable(runtime)?true as const:undefined}:{})};
    const garages=mission?.runtime.game.garages.prepareHideoutSave();
    const dataset=importedScene?.datasetIdentity;
    const mapVisibility=dataset?.startsWith('static-world:')?mapVisibilitySwaps.snapshot(dataset):undefined;
    const saved=progression.save({location,daysPassed:days,storedCars:garages?.storedCars,mapVisibility,
      buildingSwaps:dataset?.startsWith('static-world:')?{datasetIdentity:dataset,rows:dataset===buildingSwapDataset?buildingSwaps.save(dataset).rows:[]}:undefined},slot);
    if(!saved)return false;
    garages?.commit();hunger.hoursDidntEat=0;
    sim.player.health=effects.health;
    applyPassedTime(effects.passedMinutes,true);
    law.setLevel(effects.wanted);sim.player.stamina=effects.stamina;sim.player.sprintExhausted=false;
    // PSAVE1 places CJ and restores the camera after its menu closes.
    if(!scripted&&point)restoreSavedLocation(location,true);
    return true;
  }
  function openSaveMenu(point:ScmSavePoint|undefined,scripted:boolean){
    if(!alive||paused||saveDialog.open||sim.player.health<=0)return false;
    paused=true;onOverlayToggle(true);
    sim.player.speed=0;sim.player.verticalSpeed=0;sim.player.jumpMomentum={x:0,z:0};
    const chooseSlot=campaign;
    const runtime=mission?.runtime;
    saveStoryLimit.hidden=!(walkDemo&&storyCheckpointUnavailable(runtime)&&!(runtime&&captureIntroCheckpoint(runtime,scripted)));
    saveStoryLimit.textContent='This checkpoint keeps your location and supported stats, but cannot resume this part of the story.';
    let selected:CheckpointSlot|undefined;
    const showSlots=(focus:boolean)=>{
      const slots=progression.checkpointSlots(party.isHost);
      selected=undefined;saveBack.hidden=true;saveButton.hidden=true;saveSlots.hidden=!slots;saveError.hidden=!!slots;
      saveDescription.textContent='Select a slot for this checkpoint.';
      if(!slots){saveError.textContent='Save slots are unavailable. Check browser storage and reopen the save menu.';return;}
      renderCheckpointSlots(saveSlots,slots,true,slot=>{
        selected=slot;saveSlots.hidden=true;saveBack.hidden=false;saveButton.hidden=false;saveError.hidden=true;
        const label=slot.shared?'shared room save':`slot ${slot.number}`;
        saveDescription.textContent=slot.occupied?`Replace the saved game in the ${label}?`:`Save your game to the ${label}?`;
        saveBack.focus();
      },slot=>!!slot.shared&&!party.isHost);
      if(focus)saveSlots.querySelector('button')?.focus();
    };
    if(chooseSlot)showSlots(false);
    else{
      saveSlots.hidden=true;saveBack.hidden=true;saveButton.hidden=false;saveError.hidden=true;
      saveDescription.textContent=progression.replacesCheckpoint?'This replaces your current checkpoint.':'Save your progress to this browser.';
    }
    saveBack.onclick=()=>showSlots(true);
    saveButton.onclick=()=>{
      if(!saveDialog.open||(chooseSlot&&!selected))return;
      if(!writeCheckpoint(point,scripted,selected)){
        saveError.textContent=chooseSlot?'The game could not be saved. Go back and select a slot again.':'The game could not be saved.';
        saveError.hidden=false;
        return;
      }
      hud.message('Game saved.');
      saveDialog.close();
    };
    saveDialog.showModal();
    cancelSaveButton.focus();
    return true;
  }
  cancelSaveButton.onclick=()=>saveDialog.close();
  saveDialog.onclose=()=>{
    saveButton.onclick=null;
    if(!alive)return;
    if(graphicsLost||document.hidden){pause();return;}
    paused=false;onOverlayToggle(false);
    if(!paused)canvas.focus();
  };
   const PICKUP_TEXT:Record<string,string>={HO:'Horseshoes',OY:'Oysters',SN:'Snapshots'};
   // Dead armed peds drop their gun for its leftover rounds (one-shot pickups).
   let dropAssets:{load:(weapon:number)=>Promise<{asset?:{model:any;textures:any}}>} | undefined;
   const drops=new WeaponDrops(render.scene,{
    load:async weapon=>{dropAssets??=await import('./weapons/assets').then(m=>m.openWeaponAssets(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href));return dropAssets!.load(weapon);},
   },point=>{const hit=sim.world.castRay(new RAPIER.Ray({x:point.x,y:point.y+3,z:point.z},{x:0,y:-1,z:0}),6,true,RAPIER.QueryFilterFlags.ONLY_FIXED);return hit?point.y+3-hit.timeOfImpact:undefined;});
   // CPed::CreateDeadPedMoney: wads of cash from dead peds (CPickups::CreateSomeMoney).
   const moneyDrops=new MoneyDrops(render.scene,new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href,point=>{const hit=sim.world.castRay(new RAPIER.Ray({x:point.x,y:point.y+3,z:point.z},{x:0,y:-1,z:0}),6,true,RAPIER.QueryFilterFlags.ONLY_FIXED);return hit?point.y+3-hit.timeOfImpact:undefined;});
  // Recovery takes ownership before the death animation or arrest fade has finished.
  // Keep script pad reads independent of the gameplay controls.
  const playerOutOfAction=()=>sim.player.health<=0||law.arrested;
  // Mission contacts, save discs and entrance markers must all wait for the jump
  // and landing tasks to release the player. Ground contact alone can precede that.
  const playerInControlForMission=()=>!playerOutOfAction()&&!sim.knockdown&&sim.deathRemaining<=0&&
    !sim.playerInAir&&!sim.fallLanding&&!render.nativeCharacter?.jumping;
  const pickups=new WorldPickups(sim,render.scene,new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href,{
    weaponForModel:model=>WEAPONS.find(w=>w.model?.toLowerCase()===model.toLowerCase())?.id,
    giveWeapon:(weapon,ammo)=>{const before=weapons.inventory.selected,given=weapons.inventory.give(weapon,ammo);if(given&&weapons.inventory.selected!==before)void weaponView.equip(weapons.inventory.selected);return given;},
    canPickUpWeapon:weapon=>{const info=weapons.inventory.info(weapon);return !sim.jetPack||!!info&&!!(info.flags&WEAPON_FLAG.aimWithArm);},
    heldInSlot:weapon=>{const slot=weapons.inventory.slotOf(weapon);if(slot===undefined)return undefined;const held=weapons.inventory.inSlot(slot)??0,a=held?weapons.inventory.ammo.get(held):undefined;return {weapon:held,ammo:a?a.clip+a.reserve:0,slot};},
    grantAmmo:(weapon,ammo)=>{const held=weapons.inventory.inSlot(weapons.inventory.slotOf(weapon));if(held)weapons.inventory.give(held,ammo);},
    targeting:()=>input.down('MouseAim'),
    // DoesPlayerWantNewWeapon(type, false): not with a jetpack on, nor attacking or aiming with the slot's own weapon.
    wantsNewWeapon:weapon=>{const slot=weapons.inventory.slotOf(weapon),held=slot===undefined?0:weapons.inventory.inSlot(slot)??0;
     if(held===weapon||held===0)return true;if(sim.jetPack)return false;
     return !(weapons.inventory.selected===held&&(weapons.aiming||input.down('MouseFire')));},
    wantedLevel:()=>law.level,setWantedLevel:level=>law.setLevel(level),armour:()=>sim.player.armour,setArmour:value=>{sim.player.armour=value;},
    maxHealth:()=>mission?.runtime.game.playerInfo.maxHealth??100,maxArmour:()=>mission?.runtime.game.playerInfo.maxArmour??100,
    incrementStat:(stat,value)=>{mission?.runtime.game.stats.increment(stat,value);},statValue:stat=>{try{return mission?.runtime.game.stats.get(stat)??0;}catch{return 0;}},
    // CPickups::GivePlayerGoodiesWithPickUpMI: the jetpack hands the player its task, unless he already wears one.
    // CPickup::Update leaves the jetpack where it is while ArePlayerControlsDisabled.
    onJetPack:()=>{if(sim.jetPack||playerControlsDisabled())return false;sim.startJetPack();sound.frontend(AE_FRONTEND.pickupInfo);return true;},
    // A scripted save disc reports collection to PSAVE1, which opens the frontend and owns the return from it.
    onSave:pickup=>{
      if(paused||playerControlsDisabled()||mission?.playerOnAMission())return;
      // CPickup::Update takes the save disk only when CPlayerPed::CanPlayerStartMission: the game playing, the player
      // alive and in control, no physical response (a knockdown, a fall), no primary task (climbing, swimming, the
      // jetpack, a car entry) and no attack (aiming or a weapon mid-use).
      // CPlayerPed::CanPlayerStartMission (0x609590) also rejects a script-owned primary task, even while standing.
      const canStartMission=()=>!(gameLogic.state!==0||!playerInControlForMission()||!sim.player.grounded||sim.climb||sim.player.swimming||sim.jetPack||carEntry.active||playerTasks.active||weapons.aiming||weapons.inventory.cooldown>0);
      if(!canStartMission())return;
      const point=savePoints.find(p=>Math.hypot(p.pickup[0]-pickup.position[0],p.pickup[1]-pickup.position[1],p.pickup[2]-pickup.position[2])<2);
      if(!point)return;
      if(scriptSaveDiscs&&pickup.section==='script'&&mission){
        const pool=mission.runtime.game.pickups,handle=Number(pickup.id.slice('script:'.length));
        if(!pool.exists(handle)||queuedCheckpoint&&pool.exists(queuedCheckpoint.handle))return;
        queuedCheckpoint={point,handle};mission.collectScriptPickup(handle);return true;
      }
      return openSaveMenu(point,false);
    },
    onCollect:(pickup,message)=>{
      // A pickup the script made is collected for the script too, which is what it asks after; PICKUP_ASSET_REVENUE
      // only pays out and never sets bPickupCollected.
      // CPickup::Update: collecting shakes the pad (120 ms at 100), but not a property's icon.
      if(pickup.category!=='snapshot'&&pickup.modelId!==1272&&pickup.modelId!==1273)mission?.runtime.game.pads.startShake(0,120,100,0,gameTimeMs);
      if(pickup.section==='script'&&pickup.category!=='revenue'&&mission){const handle=Number(pickup.id.slice('script:'.length));if(Number.isInteger(handle))mission.collectScriptPickup(handle);}if(!paused)sound.nativeEngine?.pickup(pickup.category,pickup.type);if(message){
        // CGarages::TriggerMessage of HO_, OY_ and SN_ONE with the counts in its ~1~s, or the _ALL line, for 5 s.
        const [code,count]=message.split(' '),name=/^(HO|OY|SN)_(ONE|ALL)$/.test(code)?PICKUP_TEXT[code.slice(0,2)]:undefined;
        if(!name)hud.message(message,5000);else{const [n1,n2]=code.endsWith('_ALL')?[-1,-1]:count.split('/').map(Number);triggerGarageMessage(code,n1,n2);}}progression.save();},
    onNotice:(_pickup,text)=>hud.help(text),
    onMission:()=>!!mission?.playerOnAMission(),
    revenueVehiclePosition:()=>{
      const ride=playerRide(),body=ride&&attachedBody(ride);
      return body?.isValid()?body.translation():undefined;
    },
  },progression.pickups,progression.ownedProperties,progression.assetRevenue,progression.assetRevenueElapsed);
  progression.readAssetRevenueElapsed=()=>pickups.pendingAssetRevenue();
  const weaponView=new WeaponView(render.scene,()=>render.nativeCharacter,new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href,weapons);
  // CEscalator's step models, loaded once from the archive; plans made before they arrive wait for them.
  sim.groundCarry=feet=>escalators.carrySpeed(feet);
  void afterStartPackage.then(()=>openEscalatorAssets(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href)).then(assets=>{if(alive)escalators.setAssets(assets);}).catch(()=>{});
  // CPed::RemoveWeaponWhenEnteringVehicle(true) as the jetpack is put on: weapon changes are locked, and the Uzi or Tec-9
  // with ammo is taken up, else the handgun slot when the pistol or sawn-off has ammo, else the weapon's model is
  // removed. The pack coming off gives the saved weapon back.
  let jetSavedWeapon:number|undefined,jetWeaponHidden=false;
  const stepJetPackWeapon=()=>{
    const inv=weapons.inventory;
    if(sim.jetPack&&jetSavedWeapon===undefined){
     jetSavedWeapon=inv.selected;jetWeaponHidden=false;
     const loaded=(id:number)=>{const a=inv.ammo.get(id);return inv.owned.has(id)&&!!a&&a.clip+a.reserve>0;};
     const smg=[28,32].find(loaded);
     if(smg!==undefined)inv.select(smg);
     // SaveCurrentWeaponAndEquipInSlot(HANDGUN): with a loaded sawn-off and an empty handgun slot that slot's weapon is
     // the fists.
     else if(loaded(22)||loaded(26)){const handgun=[...inv.owned].find(id=>id!==0&&inv.slotOf(id)===inv.slotOf(22));inv.select(handgun??0);}
     else jetWeaponHidden=true;
     void weaponView.equip(inv.selected);
    }else if(!sim.jetPack&&jetSavedWeapon!==undefined){if(inv.owned.has(jetSavedWeapon))inv.select(jetSavedWeapon);jetSavedWeapon=undefined;jetWeaponHidden=false;void weaponView.equip(inv.selected);}
  };
  // CPed::RemoveWeaponWhenEnteringVehicle as the player takes a vehicle's controls: weapon changes lock, and the SMG slot's
  // Uzi or Tec-9 with ammo, else its MP5, is taken up; that is the one weapon a driver's drive-by fires. With none the
  // weapon stays put and there is no drive-by. ReplaceWeaponWhenExitingVehicle gives the saved weapon back.
  let driverSavedWeapon:number|undefined;
  /** m_bInVehicleDontAllowWeaponChange: at a vehicle's controls last frame. */
  let driverWeaponLocked=false;
  /** WARP_CHAR_FROM_CAR_TO_COORD took him out (CTaskSimpleCarSetPedOut and a teleport): no CTaskSimpleCarGetOut, so no
   * ReplaceWeaponWhenExitingVehicle, and m_nSavedWeapon waits for the next way out of a vehicle. */
  let driverWarpedOut=false;
  /** CPlayerPedData::m_nChosenWeapon as SET_CURRENT_CHAR_WEAPON sets it in a vehicle, where ProcessWeaponSwitch may not
   * change weapons: taken up once he is out, unless ReplaceWeaponWhenExitingVehicle's SetCurrentWeapon chose again. */
  let driverChosenWeapon:number|undefined;
  /** Out by a warp with a weapon still saved: nothing is given back until he has been at a vehicle's controls again. */
  let driverHeldAfterWarp=false;
  // CPad::GetLookLeft / GetLookRight: one shoulder held and not the other, refused on the frame it is pressed and on the
  // frame the other is released; both held is look-behind (bikes then fire ahead).
  let lookQ=false,lookE=false;
  const driveByLookSide=():'left'|'right'|'forward'=>{
   const q=input.down('KeyQ'),e=input.down('KeyE'),side=q&&!e&&!(q&&!lookQ)&&!(lookE&&!e)?'left':e&&!q&&!(e&&!lookE)&&!(lookQ&&!q)?'right':'forward';
   lookQ=q;lookE=e;return side;
  };
  const DRIVER_DRIVEBY_WEAPONS=[28,32,29];
  const stepDriverWeapon=(driving:boolean)=>{
    const inv=weapons.inventory,loaded=(id:number)=>{const a=inv.ammo.get(id);return inv.owned.has(id)&&!!a&&a.clip+a.reserve>0;};
    if(driving){driverWeaponLocked=true;driverHeldAfterWarp=false;}
    else if(driverWeaponLocked){
     driverWeaponLocked=false;
     const chosen=driverChosenWeapon;driverChosenWeapon=undefined;
     // Warped out: the weapon the script chose is taken up, and the saved one stays saved until the next vehicle.
     if(driverWarpedOut){
      driverWarpedOut=false;driverHeldAfterWarp=true;
      if(chosen!==undefined&&chosen!==inv.selected&&inv.owned.has(chosen)&&inv.select(chosen))void weaponView.equip(inv.selected);
     }
    }
    if(!driving&&driverHeldAfterWarp)return;
    if(driving&&driverSavedWeapon===undefined){
     driverSavedWeapon=inv.selected;
     // RemoveWeaponWhenEnteringVehicle: without m_bCanDoDriveBy the weapon is only put away, no SMG taken up.
     if(mission?.runtime.game.playerInfo.canDoDriveBy===false)return;
     // The port's arsenal can own the three at once; the one already in hand is the slot's.
     const smg=DRIVER_DRIVEBY_WEAPONS.includes(inv.selected)&&loaded(inv.selected)?inv.selected:DRIVER_DRIVEBY_WEAPONS.find(loaded);
     if(smg!==undefined&&smg!==inv.selected){inv.select(smg);void weaponView.equip(inv.selected);}
    }else if(!driving&&driverSavedWeapon!==undefined){
     if(driverSavedWeapon!==inv.selected&&inv.owned.has(driverSavedWeapon)){inv.select(driverSavedWeapon);void weaponView.equip(inv.selected);}
     driverSavedWeapon=undefined;
    }
  };
  // Player car/bike drive-bys expose the right-hand model while the shooting association blends.
  weaponView.visible=(left=false)=>!playerWeaponHiddenByScript&&!render.scriptPlayerHidden&&!phones.get('player')?.active&&!jetWeaponHidden&&(!worldCar?.occupied||!left&&carEntry.driveByActive)&&!fleet?.occupiedPlane&&!fleet?.occupiedBoat&&(!fleet?.occupiedBike||!left&&fleet.occupiedBike.riderDriveByActive)&&(!carEntry.active||carEntry.phase==='approach'||carEntry.phase==='seated'&&!left&&carEntry.driveByActive);
  weapons.muzzle=left=>weaponView.muzzle(left);
  weapons.vehicleFirePose=()=>{
   const view=render.nativeCharacter;if(!view?.hasHitSpheres)return;
   const hand=view.boneMatrix(24,new Matrix4());if(!hand)return;
   const e=hand.elements,p=view.root.getWorldPosition(new Vector3());
   // Bone local axes remain native; only the world rows change from (x,y,z) to (x,-z,y).
   return {handMatrix:[[e[0],-e[2],e[1]],[e[4],-e[6],e[5]],[e[8],-e[10],e[9]],[e[12],-e[14],e[13]]],owner:[p.x,-p.z,p.y]};
  };
  weapons.playerMove=()=>{const view=render.nativeCharacter;return view&&{blendRatio:view.moveBlendRatio,sprinting:view.sprinting};};
  const worldFx=new WorldFx(render.scene,sim,render.camera);
  const wadeWalkers:WadeWalker[]=[];
  let ignitionEvents:(WorldBoat|ScriptCar)[]=[];
  const queueVehicleIgnition=(vehicle:WorldBoat|ScriptCar)=>{ignitionEvents.push(vehicle);};
  worldFx.onBoatIgnition=queueVehicleIgnition;
  const deliverVehicleIgnitions=()=>{
   if(!ignitionEvents.length)return;
   const events=ignitionEvents;ignitionEvents=[];
   for(const vehicle of events){
    if(vehicle.disposed||!vehicle.body.isValid())continue;
    pedestrians?.vehicleOnFire(vehicle.body.translation(),()=>vehicle.disposed||!vehicle.body.isValid()?undefined:vehicle.body.translation());
    if(isScriptCar(vehicle)){
     police?.vehicleOnFire(vehicle);emergency?.vehicleOnFire(vehicle);traffic?.vehicleOnFire(vehicle);driveby?.vehicleOnFire(vehicle);
    }
    evacuateScriptOccupants(vehicle);
   }
  };
  const scriptShadows=new NativeScriptShadows(render.scene);
  let scriptShadowFrameAt=-1,scriptShadowFrame:import('./render/nativeScriptShadow').ScriptShadow[]=[];
  worldFx.collisionSources=()=>importedScene?.sources;weapons.fires.onSteam=(p,rise)=>worldFx.fireSteam([p.x,p.y,p.z],rise);weapons.fires.waterMultiplier=()=>iosWaterExtinguishMultiplier(mission?.runtime.headName,mission?.runtime.secondName);weapons.fires.frameCounter=()=>gameFrameCounter;worldFx.waterLevel=(x,y)=>render.lighting.water.levels?.level(x,y);
  weapons.waterLevel=(x,y,z,touchingWater)=>render.lighting.water.levels?.level(x,y,z,touchingWater);
  void afterStartPackage.then(()=>worldFx.load(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href)).then(()=>{if(alive&&worldFx.ready)weapons.fx=worldFx;}).catch(error=>{worldFx.error=String(error);});
  // CCamera::Find3rdPersonCamTargetVector: third-person shots go through the crosshair at (0.53, 0.4) of the screen;
  // the sniper scope aims down the middle.
  // A script's aim (TASK_AIM_GUN_AT_COORD) points from his chest at its point.
  const scratchAimFrom=new Vector3();
  const aimDirection=()=>scriptAim?scratchAim.copy(scriptAim).sub(scratchAimFrom.set(sim.player.position.x,sim.player.position.y+1.4,sim.player.position.z)).normalize():render.scoped?render.camera.getWorldDirection(scratchAim):scratchAim.set(AIM_CROSSHAIR_NDC.x,AIM_CROSSHAIR_NDC.y,.5).unproject(render.camera).sub(render.camera.position).normalize();
  weaponView.aimDirection=aimDirection;
  // CCamera::Find3rdPersonCamTargetVector(20, ped + (0,0,0.7)): the crosshair ray's point nearest the ped's upper body
  // (the entity sits about a metre above the feet), carried 20 units on along the ray.
  const scratchAimTarget=new Vector3();
  weaponView.aimTarget=()=>{if(scriptAim)return scratchAimTarget.copy(scriptAim);const d=aimDirection(),c=render.camera.position,p=sim.player.position;return scratchAimTarget.copy(c).addScaledVector(d,d.x*(p.x-c.x)+d.y*(p.y+1.7-c.y)+d.z*(p.z-c.z)+20);};
  // CTaskSimpleUseGun's PISTOLWHIP: GUN_BUTT, or GUN_BUTT_crouch ducked, from the pistlwhp group.
  weapons.onPistolWhip=crouched=>{
   const view=render.nativeCharacter,clip=crouched?'gun_butt_crouch':'gun_butt';
   // Drop the aim command before sampling the first strike pose this frame.
   view?.setWeaponAim();
   view?.setWeaponPose();
   view?.playMeleeReaction(clip);
   return view?.reactionDuration(clip);
  };
  weapons.onSound=(event,id,position,source)=>sound.combat(event,id,position,source);
  NativeWeaponAudio.canSeeOutside=()=>render.lighting.area===0;
  // CEventDamage::AffectsPed's MAKE_PLAYER_FIRE_PROOF and ComputeWillKillPed's CHEAT_NO_ONE_CAN_STOP_US (the AK recruit cheat).
  sim.playerFireProof=()=>!!mission?.runtime.game.playerInfo.fireProof;sim.playerWeaponProof=playerWeaponProofCheat;
  // IsSoftLanding for the ground CJ has just come down on, by the material under his feet.
  sim.landingSoft=()=>{const contact=importedScene&&sampleNativeGroundLighting(sim.world,sim.player.position,sim.playerCollider,importedScene.sources);return !!contact&&surfaceSoftLand?.get(contact.material)===true;};sim.headScriptName=()=>mission?.runtime.headName;
  const vehicleAtContact=(collider:import('@dimforge/rapier3d-compat').Collider)=>{
   const body=collider.parent()?.handle;
   if(body===undefined)return;
   if(worldCar&&!worldCar.disposed&&worldCar.car.body.handle===body)return worldCar;
   for(const {vehicle} of fleet?.nativeVehicles()??[])if(vehicle.car.body.handle===body)return vehicle;
  };
  const collisionSourceAt=(handle:number)=>importedScene?.sources.get(handle)?.source??scriptObjectViews?.collisionSource(handle);
  const aircraftWheelLight:AircraftWheelLight=(hit,wheel)=>{
   const source=collisionSourceAt(hit.collider.handle);
   if(source)return nativeCollisionSurface(source,hit)?.light;
   // An aircraft touching another vehicle inherits that vehicle's packed byte for the same line.
   const vehicle=vehicleAtContact(hit.collider);
   return vehicle&&('collisionLightForWheel' in vehicle?vehicle.collisionLightForWheel(wheel):DEFAULT_COLLISION_LIGHT);
  };
  weapons.onBulletHit=(hit,point,angle,vehicleHint)=>{
    const collisions=sound.nativeEngine?.collisions;if(!collisions||paused)return;
    const handle=hit.collider.handle,parent=vehicleHint===undefined?hit.collider.parent()?.handle:undefined,vehicle=vehicleHint??([...(fleet?.cars??[])].some(c=>parent===c.car.body.handle)||[...(fleet?.planes??[]),...(fleet?.boats??[]),...(fleet?.bikes??[]),...(fleet?.trains??[])].some(v=>parent===v.body.handle));
    const ped=!vehicle&&pedestrians?.targets().some(t=>t.handle===handle);
    const record=importedScene?.sources.get(handle),surface=vehicle?SURFACE.car:ped?SURFACE.ped:record?nativeCollisionSurface(record.source,hit)?.material:undefined;
    if(surface!==undefined)collisions.reportBulletHit(surface,{x:point.x,y:-point.z,z:point.y},angle);
  };
  weapons.onPedBulletHit=(point,angle)=>{if(!paused)sound.nativeEngine?.collisions.reportBulletHit(SURFACE.ped,{x:point.x,y:-point.z,z:point.y},angle);};
  weapons.onWaterBulletHit=point=>{if(!paused)sound.nativeEngine?.collisions.reportBulletHit(SURFACE.waterShallow,{x:point.x,y:-point.z,z:point.y},0);};
  // CCrime::ReportCrime passes PoliceDontCareAboutCrimesAgainstPedType for the victim, which divides the chaos by 3.
  weapons.policeHelis=()=>police?.helis??[];
  weapons.onCrime=(type,victim,queued,dontCareOverride)=>{const dontCare=dontCareOverride??!!pedestrians?.policeDontCare(victim);if(queued){if(victim)law.registerCrime(type,victim,dontCare);}else law.crime(type,victim,dontCare);};
  // CGangWars::GangWarFightingGoingOn zeroes the chaos a crime adds (CWanted::ReportCrimeNow).
  law.native.gangWarFighting=()=>!!gangWars?.gangWarFightingGoingOn();
  // CWanted::ReportCrimeNow's police scanner: a crime that raises the level is reported (NativePoliceScanner) for where
  // the player stood, the smallest type-0 navigation zone there, and what he is in or on.
  law.native.crimePosition=()=>({x:sim.player.position.x,y:-sim.player.position.z,z:sim.player.position.y});
  law.native.onLevelRaisedByCrime=(type,position)=>{
   const engine=sound.nativeEngine;if(!engine||!position)return;
   const zone=worldZones&&worldZoneAt(worldZones,[position.x,position.y,position.z],true);
   const seated=playerRide();
   const typeName=seated&&VEHICLE_AUDIO_SETTINGS[seated.modelId-400]?.[8];
   engine.crimeReported(type,{point:{x:position.x,y:position.y},
    zone:zone&&{textKey:zone.textLabel,min:[zone.min[0],zone.min[1]],max:[zone.max[0],zone.max[1]]},
    player:{inVehicle:!!seated,swimming:!!sim.player.swimming,jetPack:!!sim.jetPack&&!sim.jetPack.finished,
     vehicle:seated&&{typeForName:VEHICLE_AUDIO_TYPE_FOR_NAME.indexOf(typeName as (typeof VEHICLE_AUDIO_TYPE_FOR_NAME)[number]),remapped:'paintjob' in seated&&seated.paintjob>=0,
      primaryColour:(seated as {assets?:{colourIndices?:readonly number[]}}).assets?.colourIndices?.[0]??0}}});
  };
  law.chasedByPolice=victim=>pedestrians?.chasedByPolice(victim);
  /** CWeapon::TakePhotograph's marking: peds whose head, and script objects whose origin, the photo catches with a
   * clear line from two units in front of the camera (to 1.5 units short of the head, toward the camera). */
  const markPhotographed=()=>{
   const camera=render.camera,from=camera.getWorldPosition(new Vector3()),start=from.clone().addScaledVector(camera.getWorldDirection(new Vector3()),2);
   const clear=(to:Vector3)=>{const d=to.clone().sub(start),length=d.length();return length<=0||!sim.world.castRay(new RAPIER.Ray(start,d.normalize()),Math.max(0,length-.25),true,RAPIER.QueryFilterFlags.ONLY_FIXED);};
   pedestrians?.markPhotographed(head=>inPhotograph(camera,head)&&clear(head.clone().addScaledVector(from.clone().sub(head).normalize(),1.5)));
   for(const o of mission?.runtime.game.objects.all??[]){const at=new Vector3(o.position.x,o.position.z,-o.position.y);if(inPhotograph(camera,at)&&clear(at))o.photographed=true;}
  };
  // GOODBOY in STYLE_MIDDLE for 5 s, and $50 for PED_TYPE_PLAYER1.
  // CCrime::ReportCrime's good citizen bonus: $50, and AddBigMessage of TheText.Get("GOODBOY"). The PC GXT has no such
  // key, so Get gives "" and the big message is blank: the money comes with no text.
  law.onGoodCitizen=()=>{sim.money+=50;const text=gxtHudText(gxtText('GOODBOY',''));if(text)hud.bigMessage(text,'',5000);};
  // AR_STATS.DAT and the reversed CStats::UpdateStatsWhen* routines that read it.
  let statReactions:NativeStatReactions|undefined;
  let reactionValues:readonly number[]|undefined;
  let drivingTraining:NativeDrivingTraining|undefined;
  let cyclingTraining:NativeCyclingTraining|undefined;
  let motorbikeTraining:NativeMotorbikeTraining|undefined;
  void fetch(new URL(`${import.meta.env.BASE_URL}play/world/files/data/ar_stats.dat`,location.href)).then(r=>r.ok?r.text():Promise.reject(new Error(`ar_stats.dat ${r.status}`))).then(text=>{
   const values=readActionReactionStats(text);
   reactionValues=values;
   mission?.runtime.game.stats.configureFood(values);
   drivingTraining=new NativeDrivingTraining(values);
   cyclingTraining=new NativeCyclingTraining(values);
   motorbikeTraining=new NativeMotorbikeTraining(values);
   statReactions=new NativeStatReactions(values,(stat,value,showAsIncrease=true)=>{mission?.runtime.game.stats.increment(stat,value);displayStatUpdate(showAsIncrease,stat,value);});
   const bodyExercise=new NativeBodyExercise(values);
   statReactions.onExercise=(timeStep,rate)=>{
    const game=mission?.runtime.game;if(!game)return;
    const result=applyBodyExercise(bodyExercise,timeStep,rate,game.stats,game.showUpdateStats);
    for(const message of result.messages)displayStatUpdate(message.increase,message.stat,message.value);
   };
   cyclingTraining.onExercise=(timeStep,rate)=>statReactions?.onExercise?.(timeStep,rate);
   // STAT_INC_PISTOL_SKILL (12) to STAT_INC_M4_SKILL (21) by weapon; the Tec-9 trains the Micro Uzi's stat at its rate.
   progression.skillIncrements=new Map([22,23,24,25,26,27,28,29,30,31,32].map(id=>[id,values[id===32?18:id-10]??5]));
  }).catch(error=>{console.error('ar_stats.dat failed to load',error);});
  // data/shopping.dat for CShopping, handed to each mission runtime as it starts.
  let shoppingText:string|undefined;
  void fetch(new URL(`${import.meta.env.BASE_URL}play/world/files/data/shopping.dat`,location.href)).then(r=>r.ok?r.text():Promise.reject(new Error(`shopping.dat ${r.status}`))).then(text=>{shoppingText=text;mission?.runtime.game.shopping.load(text);}).catch(error=>{console.error('shopping.dat failed to load',error);});
  // data/script/script.img: the streamed scripts (shops, gyms, vending machines), registered with each mission runtime
  // as it starts or as the archive arrives, whichever is later; fetched once the menu's button is up.
  let scriptImg:Uint8Array|undefined;
  const registerStreamedScripts=()=>{if(scriptImg&&mission)try{mission.loadStreamedScripts(scriptImg);}catch(error){console.error('script.img could not be registered',error);}};
  // Through the world's manifest: its packed copy is what the site publishes (the build leaves out the raw one).
  void afterMenuReady.then(async()=>{
   const {openStaticWorld}=await import('./assets/staticWorldArchive');
   const world=await openStaticWorld(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href),resource=world.manifest.resources.find(r=>r.path==='scripts/script.img');
   if(!resource)throw new Error('script.img is not in the world manifest');
   return (await world.resource(resource)).arrayBuffer();
  }).then(buffer=>{scriptImg=new Uint8Array(buffer);registerStreamedScripts();}).catch(error=>{console.error('script.img failed to load',error);});
  // CPlayerInfo::m_nNumHoursDidntEat and WorkOutEnergyFromHunger.
  const hunger=new NativeHunger();
  const parachuteTimer=new NativeParachuteTimer();let inAircraft=false;
  const playerMaxGroupMembers=()=>maxGroupMembers(mission?.runtime.game.stats.get(STAT_TOTAL_RESPECT)??0);
  /** CStats::DisplayScriptStatUpdateMessage into the HUD's stat box, the name from the GXT's STATnnn. */
  const displayStatUpdate=(increase:boolean,stat:number,value:number)=>{
    const game=mission?.runtime.game;if(!game||!game.showUpdateStats||game.pads.justOutOfFrontEnd||padsAfterPause||game.menus.numInUse)return;
    let current=0;try{current=game.stats.get(stat);}catch{return;}
    const bar=statUpdateBar({stat,value,widescreen:game.widescreenOn,helpShowing:hud.helpShowing()||game.help.state!==0,capped:ScmStats.isCapped(stat),current,maxGroup:Math.min(playerMaxGroupMembers(),pedestrians?.scriptGangLimit??99)});
    if(bar===undefined||!game.help.setStatUpdate(increase,stat,value,bar))return;
    hud.statUpdate(gxtHudText(gxtText(statNameKey(stat),`Stat ${stat}`)),increase,current,bar);
  };
  /** CPlayerInfo::AddHealth: up to the maximum, never lower. */
  const addPlayerHealth=(amount:number)=>{const max=mission?.runtime.game.playerInfo.maxHealth??100;sim.player.health=Math.max(sim.player.health,Math.min(max,sim.player.health+amount));};
  law.position=()=>({...sim.player.position});
  law.presence=radius=>{
   const ride=playerRide(),body=ride&&attachedBody(ride);
   const point=body?.isValid()?body.translation():{...sim.player.position,y:sim.player.position.y+PED_ORIGIN_HEIGHT};
   let count=pedestrians?.policePresence(point,radius)??0;
   const scriptPilots=new Set<WorldPlane>();
   for(const rider of scriptRiders){
    if(!rider.gone&&!rider.offset&&rider.seat==='driver'&&rider.car instanceof WorldPlane)scriptPilots.add(rider.car);
    if(rider.gone||rider.health<=0||!pedTypeInfo(rider).officer)continue;
    const p=riderPedOrigin(rider);
    if(p&&Math.hypot(p.x-point.x,p.z-point.y,-p.y-point.z)<radius)count++;
   }
   return count+(police?.presence(point,radius,ride,scriptPilots)??0);
  };
  weapons.onStealth=seconds=>render.nativeCharacter?.playReaction('kill_knife_player',seconds,true);
  weapons.onStealthAborted=()=>{const view=render.nativeCharacter;if(view?.reactionName==='kill_knife_player')view.clearReaction();};
  law.onArrest=()=>{arrested=true;input.clear();};
  /** Native axes: x east, y north, z up. */
  const nativePlayerPosition=():[number,number,number]=>[sim.player.position.x,-sim.player.position.z,sim.player.position.y];
  const nativePlayerOrRidePosition=():[number,number,number]=>{
   const ride=playerRide(),body=ride&&attachedBody(ride),p=body?.isValid()?body.translation():undefined;
   return p?[p.x,-p.z,p.y]:nativePlayerPosition();
  };
  const cityUnlocked=()=>mission?.runtime.game.stats.get(STAT_CITY_UNLOCKED)??0;
  const checkForbiddenTerritory=(frame?:number)=>{
   if(!mission||!shouldCheckForbiddenTerritory(frame))return;
   if(!isForbiddenTerritory(nativePlayerOrRidePosition(),sim.player.swimming,law.level,cityUnlocked()))return;
   law.setLevel(4);
   if(frame===undefined)law.native.lastLevelChange=0;
  };
  law.native.onPassiveDecay=checkForbiddenTerritory;
  const nativeLevelAt=(p:readonly [number,number,number])=>worldZones?worldLevelAt(worldZones,[p[0],p[1],p[2]]):LEVEL_COUNTRYSIDE;
  /** CPopulation::CreateWaitingCoppers: NUM_CARS_FOR_WANTED_LEVEL empty cop cars (STATUS_ABANDONED) on the nearest
   * three road nodes within 30 units, facing the door, then NUM_COPS_FOR_WANTED_LEVEL cops 8-10 units out along the
   * exit heading over twenty tries, each needing a clear line of sight from the door, nothing within a unit and
   * ground under it; they face the door, carry the pistol above one star, and go for the player. Native `at`. */
  let entryExitGeneration=0;
  async function createWaitingCoppers(at:{x:number;y:number;z:number},exitAngle:number){
   const wanted=law.level,generation=entryExitGeneration,{cops,cars}=waitingCoppers(wanted),createAt={x:at.x,y:at.z+1,z:-at.y};
   const canPublish=()=>alive&&render.lighting.area===0&&law.level===wanted&&entryExitGeneration===generation;
   const model=police?.defaultPoliceCar(),officer=police?.defaultOfficerModel();
   if(cars&&model!==undefined&&traffic&&fleet){
    let left=cars;
    const roads=await traffic.loadRoadNodesNear(createAt,30,3).catch(()=>[]);
    for(const node of roads){
     if(!canPublish())return;
     const car=await fleet.spawnTrafficCar(model,{x:node.x,y:node.y,z:node.z},Math.atan2(-(createAt.x-node.x),-(createAt.z-node.z)),canPublish);
     if(!car)continue;car.driverless=true;if(!--left)break;
    }
   }
   if(!cops||!officer||!pedestrians)return;
   let left=cops;
   for(let i=0;i<20&&left>0;i++){
    if(!canPublish())return;
    const spot=waitingCopSpot({x:at.x,y:at.y},exitAngle,i,Math.random),x=spot.x,z=-spot.y;
    const eye=createAt,d={x:x-eye.x,y:0,z:z-eye.z},length=Math.hypot(d.x,d.z);
    const closeToSpot=(p:{x:number;y:number;z:number})=>Math.hypot(p.x-x,p.z-z)<=1;
    const clear=()=>{
     const vehicles=[...(fleet?.cars??[]),...(fleet?.bikes??[]),...(fleet?.boats??[]),...(fleet?.planes??[]),...(fleet?.trains??[])]
      .filter(v=>!v.disposed&&v.body.isValid());
     if(closeToSpot(sim.player.position)||pedestrians?.hasPedOriginNear2D(x,z,1)||vehicles.some(v=>closeToSpot(v.body.translation())))return false;
     const vehicleBodies=new Set(vehicles.map(v=>v.body.handle));
     return !sim.world.castRay(new RAPIER.Ray(eye,{x:d.x/length,y:0,z:d.z/length}),length,true,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,sim.playerCollider,undefined,collider=>{
      const parent=collider.parent(),kind=scriptGroundSurfaceKind(collider);
      return kind==='building'||kind==='object'||!!parent&&vehicleBodies.has(parent.handle)||
       (kind===undefined||kind==='unknown')&&(!parent||parent.isFixed());
     });
    };
    if(!clear())continue;
    const hit=sim.world.castRay(new RAPIER.Ray({x,y:eye.y,z},{x:0,y:-1,z:0}),eye.y+1000,true,RAPIER.QueryFilterFlags.ONLY_FIXED|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,sim.playerCollider,undefined,isScriptGround);
    if(!hit)continue;
    const id=await pedestrians.spawnWaitingOfficer(officer,wanted,{x,y:eye.y-hit.timeOfImpact,z},Math.atan2(eye.x-x,eye.z-z),()=>canPublish()&&clear());
    if(id!==false)left--;
   }
  }
  /** Saves commit the days-passed counter atomically with the slot. Every
   * other time skip books it here. SetGameClock always advances the date. */
  function applyPassedTime(minutes:number,daysAlreadySaved:boolean){
    const days=sim.passTime(minutes),game=mission?.runtime.game;
    if(days>0&&!daysAlreadySaved)game?.stats.increment(STAT_DAYS_PASSED_IN_GAME,days);
    game?.clock.setGameClock(Math.floor(sim.timeMinutes/60),sim.timeMinutes%60,sim.weekDay,gameTimeMs);
    pickups.passTime(minutes);drops.passTime(minutes);moneyDrops.passTime(minutes);
  }
  const gameLogicWorld:GameLogicWorld={
   setPadCamera:held=>{skipPadCamera=held;},
    playerOnAMission:()=>!!mission?.playerOnAMission(),
   // CGameLogic::Update waits for PEDSTATE_DEAD: CTaskSimpleDie raises CEventDeath once the death clip has finished and
   // the ped stands, is in water or has no collision (a seat). bIsDyingStuck, the fallback for a body that never comes to
   // rest, is set by unreversed code; the four-second death timer running out stands in for it.
   isPlayerDead:()=>{const view=render.nativeCharacter;return sim.player.health<=0&&(!view||view.reactionName!==undefined&&view.reactionPlayedOut&&(sim.player.grounded||sim.player.swimming||!sim.playerCollider.isEnabled())||sim.deathRemaining<=0);},
   isPlayerArrested:()=>arrested,
   // CGameLogic::Update takes the restart query from outside the door CJ came in by (GetPositionRelativeToOutsideWorld).
   playerPosition:()=>entryExits?entryExits.positionRelativeToOutsideWorld(nativePlayerPosition()):nativePlayerPosition(),
   wantedLevel:()=>law.level,
   isFading:()=>cameraFade.fading,
   fade(direction,seconds){cameraFade.fade(seconds*1000,direction,gameTimeMs,!!mission?.runtime.game.camera.ignoreFadingStuffForMusic);},
   // The browser crosshair follows the aiming state, so there is none to clear.
   clearCrossHairs(){},
   clearMessages(){hud.message('');},
   resetWastedText(){hud.whiteMiddleMessage('');},
   // CPed::ClearWeapons also takes the goggles off (RemoveGogglesModel), and their vision with them.
   punish(fee){sim.money=Math.max(0,sim.money-fee);weapons.inventory.strip();weapons.vision=null;weapons.goggles=undefined;void weaponView.equip(0);progression.save();},
   showWastedMessage(){hud.whiteMiddleMessage('wasted',4000);},
   showBustedMessage(){hud.whiteMiddleMessage('busted',5000);},
   passTime:minutes=>applyPassedTime(minutes,false),
   incrementStat:(stat,value)=>{mission?.runtime.game.stats.increment(stat,value);},
   endGangWar:()=>{gangWars?.endGangWar(false);},
   resurrect:result=>{
    restorePlayerDuringResurrection(result);
    mission?.restoreAfterResurrection();
   },
   // CPlayerInfo's bust lines need the engine-wide CRT stream, which the
   // browser does not share yet, so no line is selected.
  };
  // A timer can expire before the fade or be bypassed entirely. Release the actual
  // seat, including camera exclusion and input, on either path.
  function releaseRideForRecovery(){
    const at={...sim.player.position};
    if(playerPassenger)leavePassengerSeat(true);
    carEntry.cancel();bikeApproach=undefined;bikeMount.abandon();
    const car=worldCar?.occupied?worldCar:fleet?.occupied;
    car?.setPedOut(at);
    const bike=fleet?.occupiedBike;
    if(bike&&sim.player.health<=0){
      // Re-enabling the capsule at the saddle makes it stand on the frame through
      // the failure fade. Prefer clear ground beside the bike, even on a slope.
      const foot=bike.exitFoot();
      bike.finishExit(foot??at);
      if(!foot)sim.ignoreVehicleOnExit(bike.body);
    }else (bike??fleet?.occupiedBoat??fleet?.occupiedPlane)?.finishExit(at);
  }
  /** Shared restoration; scripted resets keep the current native origin and do not run the death/arrest prelude. */
  function restorePlayerDuringResurrection(result:import('./simulation/nativeRestart').RestartResult,scripted=false){
    // Read the old health before resetPlayer fills it. The stat changes at
    // resurrection and CPlayerInfo refreshes the health ceiling on its next tick.
    if(mission)statReactions?.respawn(sim.player.health,mission.runtime.game.stats.get(STAT_MAX_HEALTH));
    playerTasks.clear(playerTaskBody());
    releaseRideForRecovery();
    arrested=false;law.clear();
    render.scriptPlayerHidden=false;playerAreaCode=0;weapons.lock=undefined;
    // RestorePlayerStuffDuringResurrection's MakePlayerSafe(false): no proofs, damageable again, cars too.
    sim.playerProofs=undefined;sim.playerCanBeDamaged=true;law.native.everybodyBackOff=false;fleet?.setAllCanBeDamaged(true);
    // ResetForResurrectionAndFadeOut: CWorld::ClearExcitingStuffFromArea(player, 4000, true) where he fell, and again at
    // the restart point after the teleport: every deletable ped and vehicle (police crews, cars and helicopters of the
    // chase included) goes, with the fires and projectiles; recruits, mission entities and locked cars stay. Before it,
    // CCarCtrl::ClearInterestingVehicleList (so none of his cars goes to the impound) and
    // CGarages::CloseHideOutGaragesBeforeSave (the safehouse garages shut on what is in them).
    fleet?.clearInterestingVehicleList();if(!scripted)mission?.runtime.game.garages.closeHideOutGaragesBeforeSave();
    clearExcitingStuff(sim.player.position,4000);
    // RestorePlayerStuffDuringResurrection: back to the normal world (area 0) with an empty door stack. From an
    // interior the outside world at the restart point has to stream in first, as a save point's does.
    const inside=render.lighting.area!==0;entryExits?.clearStack();
    // CGame::currArea = AREA_CODE_NORMAL_WORLD (GameLogic.cpp:407), which GET_AREA_VISIBLE reads.
    if(mission)mission.runtime.game.currentArea=0;
    // RestorePlayerStuffDuringResurrection: CTimeCycle::StopExtraColour(0), and AudioEngine.StopPoliceScanner(true).
    localLighting.stopExtraColour(false);sound.nativeEngine?.policeScanner.stopScanner(true);
    if(playerAttached){playerAttached.savedWeapon=undefined;detachPlayer();}
    playerGetUp=0;playerStuckUnderCar=false;playerFallClip=undefined;render.nativeCharacter?.clearReaction();render.nativeCharacter?.resetLocomotion();
    // RestorePlayerStuffDuringResurrection teleports the ped's origin, a unit above its feet, to the restart point plus
    // one (GameLogic.cpp:397): the feet stand on the point itself, where the ped's collision settles him. The browser
    // starts him a tenth up (the points sit a few centimetres under their ground here), inside the snap to the ground,
    // so he stands rather than dropping a metre into a landing.
    sim.respawn={x:result.position[0],y:result.position[2]+(scripted?0:.1),z:-result.position[1]};
    sim.resetPlayer();
    // RestorePlayerStuffDuringResurrection: health back to CPlayerInfo::m_nMaxHealth.
    sim.player.health=mission?.runtime.game.playerInfo.maxHealth??100;
    // CGameLogic::Update's restart: m_nNumHoursDidntEat = 0 after the twelve hours pass.
    if(!scripted)hunger.hoursDidntEat=0;
    // CPostEffects::ScriptResetForEffects: the script's heat haze and darkness filter go.
    postEffects.scriptResetForEffects();
    rebuildPlayerIfNeeded();
    sim.player.heading=(result.heading*Math.PI/180+Math.PI)%(Math.PI*2);
    render.yaw=sim.player.heading+Math.PI;input.clear();
    clearExcitingStuff(sim.respawn,4000);
    // CGarages::PlayerArrestedOrDied: a respray or bomb shop door down on him goes back up, the other garages shut, and
    // the garage message is over.
    if(mission)mission.runtime.game.garages.playerArrestedOrDied(mission.runtime.game.garageMessage);
    // CStreaming loads the collision under a teleported player before he falls (m_bIsStaticWaitingForCollision): the
    // restart point's window is asked for at once and the hold keeps him there until it is in, as for a script's
    // teleport.
    if(!inside){scriptTeleported=true;requestFollowingTerrain(true);}
    if(inside&&staticWorld&&!savedTransfer){
     stopFollowingTerrain();
     requestLiveTerrain({kind:'restart',x:result.position[0],y:result.position[1],z:result.position[2],heading:sim.player.heading,quiet:true,failures:0});
    }
  }
  const resetPlayerUponResurrection=()=>{
   gameLogicWorld.clearMessages();fleet?.clearInterestingVehicleList();clearExcitingStuff(sim.player.position,4000);
   gameLogicWorld.passTime(720);gameLogic.clearSkip(false,{fade:gameLogicWorld.fade,setPadCamera:held=>gameLogicWorld.setPadCamera?.(held)});
   const p=sim.player.position;restorePlayerDuringResurrection({position:[p.x,-p.z,p.y+1],heading:(sim.player.heading-Math.PI)*180/Math.PI},true);
   gameLogicWorld.resetWastedText?.();gameLogic.state=GAMELOGIC_STATE_PLAYING;gameLogic.timeOfLastEvent=0;
   garageHold=false;
  };
  // CGameLogic's trip skip reaches the world through this. CPad::IsDPadRightPressed is the frame's own edge, kept
  // below each frame from the pad the held keys make.
  // CHud's big messages outside STYLE_MIDDLE and STYLE_WHITE_MIDDLE, stepped by game time.
  // LoadPathFindData: an area loads, then takes the script's stored switches.
  pathAreaLoaded.hook=(areas,areaId)=>{const switches=mission?.runtime.game.nodeSwitches.switches;if(switches?.length)applyStoredSwitches(areas,areaId,switches);};
  const carRecordings=new ScriptCarRecordingStore(async()=>{
   const world=await openStaticWorld(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href);
   const resource=world.manifest.resources.find(r=>r.path==='data/paths/carrec.img');
   if(!resource)throw new Error('carrec.img is not in the world manifest');
   return world.resource(resource);
  });
  const hudBigMessages=new NativeHudBigMessages();let hudBigMessagesClock=0;
  let skipButtonDown=false,skipButtonPressed=false,skipPadCamera=false,tripSkipHelpShown=false;
  let tripSkipTerrain:{x:number;y:number;z:number}|undefined;
  // CPad::DisablePlayerControls includes SET_PLAYER_CONTROL, the cutscene flag, and bCamera during a trip skip.
  /** CPad's PLAYERCONTROL_GARAGE: a Pay 'n' Spray holds the player while his car is in it. */
  let garageHold=false;
  const playerControlsDisabled=()=>playerOutOfAction()||loadingCheckpoint()||resumeModelLoad||mission?.playerControl===false||
    mission?.runtime.game.pads.safeForCutscene[0]===true||sim.playerHeld||skipPadCamera||garageHold;
  const remoteMode=()=>mission?.remote.inRemoteMode===true;
  sim.streamingFocus=()=>{const v=fleet?.remoteVehicle;return v&&!v.disposed?(isScriptCar(v)?v.car.body:v.body).translation():undefined;};
  /** The pad's own switches the player commands set (SET_PLAYER_ENTER_CAR_BUTTON and the rest): CPad's getters for
   * that button answer nothing while its bDisablePlayer flag is up, as they do with the controls off. */
  /** CPhysical::AttachEntityToEntity for a vehicle on a vehicle (ATTACH_CAR_TO_CAR, iOS 0x1001eee08): the attached
   * vehicle's body is made kinematic and set, after each physics step, at the parent's matrix times its own rotation
   * (CMatrix::SetRotate of the command's angles, or the rotation it had relative to the parent when the offset's x is
   * -999.9 or less), at the parent's transform of the offset (PositionAttachedEntity, 0x546FF0). The two pass through
   * each other (m_pEntityIgnoredCollision). Native rows: right, forward, up. */
  type RB=import('@dimforge/rapier3d-compat').RigidBody;
  type NativeV3={x:number;y:number;z:number};type NativeRows={right:NativeV3;forward:NativeV3;up:NativeV3};
  const attachedVehicles=new Map<object,{parent:object;offset:NativeV3;local:NativeRows;pair:string;colliders:number[]}>();
  const vehicleBodyOf=(v:object):RB|undefined=>{const b=(v as {car?:{body?:RB}}).car?.body??(v as {body?:RB}).body;return b?.isValid()?b:undefined;};
  const nativeRowsOf=(body:RB):NativeRows&{position:NativeV3}=>{
   const q=new Quaternion().copy(body.rotation()),p=body.translation(),n=(x:number,y:number,z:number)=>{const v=new Vector3(x,y,z).applyQuaternion(q);return {x:v.x,y:-v.z,z:v.y};};
   return {right:n(1,0,0),forward:n(0,0,-1),up:n(0,1,0),position:{x:p.x,y:-p.z,z:p.y}};
  };
  const rowsToPortQuaternion=(r:NativeRows)=>{const port=(v:NativeV3)=>new Vector3(v.x,v.z,-v.y);
   return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(port(r.right),port(r.up),port(r.forward).negate()));};
  const inFrame=(m:NativeRows,v:NativeV3):NativeV3=>({x:m.right.x*v.x+m.forward.x*v.y+m.up.x*v.z,y:m.right.y*v.x+m.forward.y*v.y+m.up.y*v.z,z:m.right.z*v.x+m.forward.z*v.y+m.up.z*v.z});
  const dot3=(a:NativeV3,b:NativeV3)=>a.x*b.x+a.y*b.y+a.z*b.z;
  /** CMatrix::SetRotate (Core/Matrix.cpp): the rows for rotations about x, y and z, radians. */
  const setRotateRows=(x:number,y:number,z:number):NativeRows=>{const sx=Math.sin(x),cx=Math.cos(x),sy=Math.sin(y),cy=Math.cos(y),sz=Math.sin(z),cz=Math.cos(z);
   return {right:{x:cz*cy-sz*sx*sy,y:cz*sx*sy+sz*cy,z:-(sy*cx)},forward:{x:-(sz*cx),y:cz*cx,z:sx},up:{x:cz*sy+sz*sx*cy,y:sz*sy-cz*sx*cy,z:cy*cx}};};
  const attachVehicle=(child:object,parent:object,offset?:NativeV3,rotation?:NativeV3)=>{
   const body=vehicleBodyOf(child),parentBody=vehicleBodyOf(parent);if(!body||!parentBody||child===parent)return;
   detachVehicle(child,0,0,0,false,true);
   const P=nativeRowsOf(parentBody),C=nativeRowsOf(body),d={x:C.position.x-P.position.x,y:C.position.y-P.position.y,z:C.position.z-P.position.z};
   const relative=(v:NativeV3)=>({x:dot3(P.right,v),y:dot3(P.forward,v),z:dot3(P.up,v)});
   const local=rotation?setRotateRows(rotation.x,rotation.y,rotation.z):{right:relative(C.right),forward:relative(C.forward),up:relative(C.up)};
   const pair=pairKey(body.handle,parentBody.handle),colliders:number[]=[];
   for(let i=0;i<body.numColliders();i++){const c=body.collider(i);c.setActiveHooks(RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS);colliders.push(c.handle);}
   sim.ignoredBodyPairs.add(pair);body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);
   attachedVehicles.set(child,{parent,offset:offset?{...offset}:relative(d),local,pair,colliders});
   positionAttachedVehicle(child);
  };
  /** CPhysical::DettachEntityFromEntity (0x5442F0 region; DETACH_CAR, iOS 0x1001ee0a8): dynamic again, moving with the
   * parent plus `push` units a frame along the parent's forward turned about z by `y` then about x by `x`. (The turn
   * force it may add is not.) */
  function detachVehicle(child:object,x:number,y:number,push:number,_turn:boolean,quiet=false){
   const entry=attachedVehicles.get(child);if(!entry)return;
   attachedVehicles.delete(child);sim.ignoredBodyPairs.delete(entry.pair);
   for(const h of entry.colliders)sim.world.getCollider(h)?.setActiveHooks(RAPIER.ActiveHooks.NONE);
   const body=vehicleBodyOf(child),parentBody=vehicleBodyOf(entry.parent);if(!body)return;
   body.setBodyType(RAPIER.RigidBodyType.Dynamic,true);if(quiet||!parentBody)return;
   const f=nativeRowsOf(parentBody).forward,cz=Math.cos(y),sz=Math.sin(y),cx=Math.cos(x),sx=Math.sin(x);
   const zf={x:f.x*cz-f.y*sz,y:f.x*sz+f.y*cz,z:f.z},dir={x:zf.x,y:zf.y*cx-zf.z*sx,z:zf.y*sx+zf.z*cx};
   const v=parentBody.linvel();body.setLinvel({x:v.x+dir.x*push*50,y:v.y+dir.z*push*50,z:v.z-dir.y*push*50},true);
  }
  /** PositionAttachedEntity for one attached vehicle; a vehicle on a parent rolled or pitched past 45 degrees comes off,
   * lifted a unit a frame. */
  sim.beforeWorldStep=()=>{if(scriptObjectViews&&mission)scriptObjectViews.beforePhysics(mission.scriptObjects(),sim.world.timestep);};
  sim.afterWorldStep=()=>{sceneInBroadPhase=importedScene;importedScene?.syncShadowReceiverRevision();scriptObjectViews?.afterPhysics();for(const child of attachedVehicles.keys())positionAttachedVehicle(child);};
  /** A script object as a vehicle's parent (ATTACH_CAR_TO_OBJECT): its body as the object host has it now, and gone
   * once the script's object is. */
  const scriptObjectParents=new Map<number,object>();
  /** CVehicle::bWinchCanPickMeUp, which the constructor sets: the vehicles WINCH_CAN_PICK_VEHICLE_UP has cleared it on. */
  const winchRefused=new WeakSet<object>();
  /** eVehicleType by the IDE's type: what a crane's hook asks of a vehicle (a car, a monster truck, a bike). */
  const NATIVE_VEHICLE_TYPE:Readonly<Record<string,number>>={car:0,mtruck:1,quad:2,heli:3,plane:4,boat:5,train:6,bike:9,bmx:10,trailer:11};
  const ropeVehicleType=(v:object)=>NATIVE_VEHICLE_TYPE[(v as {assets?:{vehicle?:{type?:string}}}).assets?.vehicle?.type?.toLowerCase()??'car']??0;
  const vehicleBoundsTop=(v:object)=>(v as {assets?:{collision?:{bounds?:{max:readonly number[]}}}}).assets?.collision?.bounds?.max[2]??1;
  /** A bike someone rides: the player, or a ped at its handlebars. */
  const ridden=(v:object)=>!!fleet?.bikes.has(v as never)&&((v as {occupied?:boolean}).occupied||!!(v.constructor as {hasDriverPed?:(b:unknown)=>boolean}).hasDriverPed?.(v));
  /** A vehicle on a crane's rope: its body read and moved in native axes (speeds a 50th of a second). */
  const ropeVehicleBody=(v:object):import('./simulation/ScmRopes').RopeVehicle|undefined=>{
   const body=vehicleBodyOf(v);if(!body)return undefined;
   const rows=nativeRowsOf(body),lv=body.linvel();
   return {position:rows.position,velocity:{x:lv.x/50,y:-lv.z/50,z:lv.y/50},matrix:{right:rows.right,forward:rows.forward,up:rows.up},
    mass:(v as {mass?:number}).mass??1500,model:(v as {modelId?:number}).modelId??-1,top:vehicleBoundsTop(v),
    scorched:!!(v as {wrecked?:boolean}).wrecked,riddenBike:ridden(v),
    setPosition:p=>body.setTranslation({x:p.x,y:p.z,z:-p.y},true),
    setVelocity:u=>body.setLinvel({x:u.x*50,y:u.z*50,z:-u.y*50},true),
    setMatrix:m=>{const q=rowsToPortQuaternion(m).normalize();body.setRotation({x:q.x,y:q.y,z:q.z,w:q.w},true);},
    pointSpeed:o=>{const a=body.angvel(),w={x:a.x/50,y:-a.z/50,z:a.y/50};
     return {x:lv.x/50+w.y*o.z-w.z*o.y,y:-lv.z/50+w.z*o.x-w.x*o.z,z:lv.y/50+w.x*o.y-w.y*o.x};}};
  };
  const scriptObjectParent=(handle:number)=>{
   let parent=scriptObjectParents.get(handle);
   if(!parent){parent={scriptObject:handle,get body(){return scriptObjectViews?.bodyOf(handle);},get disposed(){return !mission?.runtime.game.objects.exists(handle);}};scriptObjectParents.set(handle,parent);}
   return parent;
  };
  function positionAttachedVehicle(child:object){
   const entry=attachedVehicles.get(child);if(!entry)return;
   const body=vehicleBodyOf(child),parentBody=vehicleBodyOf(entry.parent),objectParent=(entry.parent as {scriptObject?:number}).scriptObject!==undefined;
   if(!body||!parentBody&&!objectParent||(entry.parent as {disposed?:boolean}).disposed){detachVehicle(child,0,0,0,false,!body);return;}
   // An object whose body the host has not drawn yet holds the vehicle where it is.
   if(!parentBody)return;
   const P=nativeRowsOf(parentBody);
   // Only a vehicle parent rolled or pitched past 45 degrees lets go; an object's load moves with it.
   if(!objectParent&&(Math.abs(P.right.z)>.707||Math.abs(P.forward.z)>.707)){detachVehicle(child,0,0,1,false);return;}
   const rows={right:inFrame(P,entry.local.right),forward:inFrame(P,entry.local.forward),up:inFrame(P,entry.local.up)},o=inFrame(P,entry.offset);
   body.setTranslation({x:P.position.x+o.x,y:P.position.z+o.z,z:-(P.position.y+o.y)},true);
   const q=rowsToPortQuaternion(rows);body.setRotation({x:q.x,y:q.y,z:q.z,w:q.w},true);body.setLinvel(parentBody.linvel(),true);
  }
  /** The script searchlights' beams as this frame found them (CTheScripts::RenderAllSearchLights draws them). */
  let searchlightBeams:ReturnType<NonNullable<typeof mission>['stepSearchlights']>=[];
  /** CWorld::ProcessLineOfSight against buildings alone, native coordinates in and out: the point struck. */
  const searchlightLineOfSight=(from:{x:number;y:number;z:number},to:{x:number;y:number;z:number})=>{
   const a={x:from.x,y:from.z,z:-from.y},d={x:to.x-from.x,y:to.z-from.z,z:-(to.y-from.y)},l=Math.hypot(d.x,d.y,d.z);if(!(l>1e-6))return undefined;
   const hit=sim.world.castRay(new RAPIER.Ray(a,{x:d.x/l,y:d.y/l,z:d.z/l}),l,true,RAPIER.QueryFilterFlags.ONLY_FIXED);if(!hit)return undefined;
   const t=hit.timeOfImpact/l;return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t};
  };
  const padSwitchedOff=(button:'duck'|'enterCar'|'fireWeapon'|'jump'|'cycleWeapon')=>!!mission?.runtime.game.pads.disabled[0][button];
  // FindPlayerVehicle(-1, false) uses the player's seat, including passengers, and excludes remote vehicles.
  const tripSkipRide=()=>{const ride=playerRide();return isScriptDrivable(ride)&&!ride.disposed?ride:undefined;};
  const skipWorld:SkipWorld={
   canSeeOutside:()=>render.lighting.area===0,
   isFading:()=>cameraFade.fading,
   playerRoadVehicle:tripSkipRide,
   playerSwimming:()=>sim.player.swimming,
   playerLeavingCar:()=>passengerExitPending||carEntry.phase==='waitSlow'||carEntry.phase==='getOut'||carEntry.phase==='closeOutside'||carEntry.phase==='jumpOut'||carEntry.phase==='getUp'||carEntry.phase==='crawlOut'
    ||bikeMount.phase==='waitSlow'||bikeMount.phase==='getOff'||bikeMount.phase==='jumpOff',
   skipButtonJustPressed:()=>skipButtonPressed,
   setPadCamera:held=>{skipPadCamera=held;if(!held)tripSkipTerrain=undefined;},
   fade:(direction,seconds)=>gameLogicWorld.fade(direction,seconds),
   // CMessages::AddBigMessage(TheText.Get("SKIP"), 4500, STYLE_BOTTOM_RIGHT).
   showSkipMessage:()=>{mission?.runtime.game.messages.addBigMessage2('SKIP',4500,1,false,gameTimeMs);},
   clearHudMessage:()=>{hud.message('');},
   // CGameLogic::UpdateSkip loads the new collision and scene while the screen is black (iOS 0x1001adac0).
   prepareSkipDestination:([x,y,z])=>{
    if(!staticWorld||!importedScene||!follower)return true;
    const point={x,y:z,z:-y};
    if(follower.covers(point)&&!follower.snapshot().pending&&!installingScene){
     // The scene can be committed between physics steps. Rapier adds its colliders to the broad phase on the next step.
     return sceneInBroadPhase===importedScene;
    }
    tripSkipTerrain=point;
    requestFollowingTerrain();
    return false;
   },
   // UpdateSkip's move, in native coordinates.
   teleportForSkip:(position,headingDegrees)=>{
    tripSkipTerrain=undefined;
    const [x,y,z]=position;
    const ride=tripSkipRide(),arrival={x,y:z,z:-y};
    if(ride){
     const body=ride.car.body,yaw=scriptCarRotation(headingDegrees);
     fleet?.clearSpaceFor(ride,arrival);
     // Teleport and SetHeading, then PlaceOnRoadProperly before giving the vehicle its forward speed.
     body.setTranslation(arrival,true);body.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},true);
     ride.placeOnRoadProperly(collider=>{
      const kind=scriptGroundSurfaceKind(collider);
      return kind!=='object'&&kind!=='dummy';
     });
     const launch=new Vector3(0,0,-20).applyQuaternion(new Quaternion().copy(body.rotation()));
     body.setLinvel(launch,true);body.setAngvel({x:0,y:0,z:0},true);
     sim.player.position={...body.translation()};sim.player.previous={...sim.player.position};
     render.yaw=yaw;
    }else{
     fleet?.clearSpaceFor(sim.playerBody,arrival);
     // UpdateSkip's on-foot branch calls FindGroundZForCoord (iOS 0x100275120): buildings and dummies, with a 20-unit fallback.
     const ground=findGroundZForCoord(sim.world,x,-y,isScriptGround);
     // The native ped origin is one unit above the feet. Simulation stores feet and places its capsule separately.
     sim.flushPlayerTasks();stopPlayerSwim(sim.player);swimJumpoutSeconds=undefined;
     sim.placePlayerFeet(x,ground,-y);
     sim.player.speed=0;sim.player.moveBlend=0;sim.player.grounded=false;
    }
    fleet?.generateEvenIfClose();
   },
   playerPosition:()=>nativePlayerPosition(),
   passTime:minutes=>gameLogicWorld.passTime(minutes),
  };
  const arsenal=new Arsenal(hud.element,weapons);
  void afterStartPackage.then(()=>loadHudSprites(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href,['siteM16','siterocket','radardisc','radar_north','radar_centre','radar_waypoint','arrow','radarRingPlane','fist','skipicon',...NativeMap.blipSpriteNames()])).then(sprites=>{arsenal.hudSprites=sprites;navigation?.setRadarSprites(sprites);hud.fistIcon=sprites.fist;hud.skipIcon=sprites.skipicon;}).catch(()=>{});
  arsenal.onSelect=id=>{void weaponView.equip(id);};
  /** An overlay opened over a locked pointer lets it go so its controls can be clicked, without that pausing the game. */
  let overlayReleasedLock=false,lockLostAt=-Infinity;
  const releaseLockForOverlay=()=>{if(document.pointerLockElement!==canvas)return;overlayReleasedLock=true;document.exitPointerLock();};
  render.shadowReceivers=(footprint,projection)=>{
    if(!importedScene)return {chunks:[],candidateCount:0,triangleCount:0,vertexCount:0};
    return importedScene.shadowReceivers(footprint,projection);
  };
  // CCollision::BuildCacheOfCameraCollision: the cone cast tests buildings, vehicles and objects, never peds, and not the
  // car the player is climbing into (CTaskComplexEnterCar::GetCameraAvoidVehicle). CCamera::CameraVehicleModeSpecialCases:
  // in a vehicle, cars whose speed relative to it is at least sqrt(0.1) units a frame (sqrt(1) above 0.2 units a
  // frame) are passed through, and objects are tested only while it is that slow; the trailer it tows is an extra
  // entity to ignore.
  const ENTER_AVOID_PHASES=new Set(['align','locked','open','pullout','getIn','closeInside','shuffle','getOut','draggedOut']);
  sim.cameraCollisionFilter=()=>{
    const own=worldCar?.occupied?worldCar.car.body:fleet?.occupiedBike?.body??fleet?.occupiedBoat?.body??fleet?.occupiedPlane?.body;
    const avoid=carEntry.active&&ENTER_AVOID_PHASES.has(carEntry.phase!)?carEntry.car?.car.body.handle:undefined;
    const towed=(worldCar?.occupied?worldCar:fleet?.occupied)?.towedVehicle?.car.body.handle;
    let vehicles:Set<number>|undefined;
    let slow=true,relSq=0,v0={x:0,y:0,z:0};
    if(own){v0=own.linvel();const speed=Math.hypot(v0.x,v0.y,v0.z)/50;slow=speed<=.2;relSq=slow?.1:1;}
    const scene=importedScene;
    return {
      body:body=>{
        if(pedestrians?.bodyHandles.has(body.handle)||body.handle===avoid||body.handle===towed)return true;
        // On foot, props and vehicles both block the view. Build the vehicle
        // lookup only once an occupied vehicle has another actor in range.
        if(!own)return false;
        if(!vehicles){
          vehicles=new Set<number>();
          for(const car of fleet?.cars??[])vehicles.add(car.car.body.handle);
          for(const list of [fleet?.bikes,fleet?.boats,fleet?.planes])for(const v of list??[])vehicles.add(v.body.handle);
        }
        if(vehicles.has(body.handle)){const v=body.linvel();return relSq<=((v0.x-v.x)**2+(v0.y-v.y)**2+(v0.z-v.z)**2)/2500;}
        // Loose props and debris are objects.
        return !slow;
      },
      fixed:slow||!scene?undefined:collider=>{const kind=scene.sources.get(collider.handle)?.entityKind;return kind==='object'||kind==='dummy';},
    };
  };
  render.afterRender=()=>pedestrians?.restoreCameraHidden();
  render.beforeRender = camera => {
    // Player, pedestrian and occupant poses have now all been sampled for this draw.
    const talk=pedestrians?.facialTalkClip;
    if(talk)render.nativeCharacter?.applyChatFacialTalk(talk);
    if(talk&&mission?.hasFacialTalk&&!mission.stopped)for(const {player,ped,seconds,weight} of mission.facialTalkPoses(gameTimeExact)){
      const rider=asRider(ped);
      if(rider)occupants.applyFacialTalk(scriptRiderPoseKey(rider),talk,seconds,weight);
      else (player?render.nativeCharacter:onFoot(ped)?.view)?.applyFacialTalk(talk,seconds,weight);
    }
    const night=nativeDayNightBalance(sim.timeMinutes),{nativeWorldAmbient,nativeObjectAmbient,sunLightMultiplier}=render.lighting;
    const localLights=render.pointLights;
    const standaloneCar=worldCar&&!worldCar.disposed&&!fleet?.cars.has(worldCar)?worldCar:undefined;
    const renderCars=standaloneCar?[...(fleet?.cars??[]),standaloneCar]:(fleet?.cars??[]);
    // CCollision::CheckPeds: on foot always, in a vehicle only while it is slow (bCamCollideWithPeds).
    {const own=worldCar?.occupied?worldCar.car.body:fleet?.occupiedBike?.body??fleet?.occupiedBoat?.body??fleet?.occupiedPlane?.body,v=own?.linvel();
     if(!v||Math.hypot(v.x,v.y,v.z)/50<=.2)pedestrians?.hideNearCamera(camera.position,camera.getWorldDirection(scratchCameraFront),camera.near);}
    weaponView.update();
    worldFx.draw(night);
    if(weatherStarted){
      const area=render.lighting.area,boats=area===0||area===5?fleet?.boats:undefined;
      wakes.update(boats??[],{camera:camera.position,forward:camera.getWorldDirection(scratchCameraFront),
        windClipped:weather.windClipped,gameTimeMs,texture:render.lighting.sunTexture.extraTexture('waterwake')});
    }
    roadsigns.update(camera.position);
    // CEscalators::Update: the streamed escalator effects build their steps near the camera and move them.
    if(importedScene&&escalators.ready){
      // A new streaming window brings new placements, and supplied effects bump the version; both need a re-read.
      if(escalatorScene!==importedScene||escalatorVersion!==importedScene.effectsVersion){
        escalatorScene=importedScene;escalatorVersion=importedScene.effectsVersion;
        for(const e of importedScene.escalatorPlacements())escalators.addEffect(e.effect,e.position,e.matrix);}
      escalators.setLighting(render.lighting.nativeWorldAmbient,render.lighting.nativeObjectAmbient,render.lighting.sunLightMultiplier);
      escalators.update(camera.position,Math.min(3,Math.max(0,elapsed-escalatorElapsed)*50));escalatorElapsed=elapsed;
    }
    // CPostEffects::Render: the timecycle post-effect colours over the frame, greyed under the goggles, scaled by
    // the player's collision lighting (ambient before brightness plus the contact surface brightness).
    {const ambient=render.lighting.nativeWorldAmbient,contact=render.contactSurfaceBrightness;
     const postFx=render.lighting.nativePostFx;
     const postFxSums=postFx?{sum1:postFx.pass1.r+postFx.pass1.g+postFx.pass1.b,sum2:postFx.pass2.r+postFx.pass2.g+postFx.pass2.b}:undefined;
     // The iOS post-effects caller selects the weighted form of GetLightingFromCol in every area.
     const light=ambient?lightingFromCol([ambient[0],ambient[1],ambient[2]],contact,false,postFxSums):SCREEN_EXTRA_MULT_INITIAL;
     // CTimer supplies scaled game time to post effects and caps a render step at three 50 Hz ticks.
     const frameSeconds=Math.min(NATIVE_MAX_FRAME_SECONDS,Math.max(0,gameTimeExact-colourFilterState.lastGameTimeMs)/1000);
     const timeStep=frameSeconds*50;colourFilterState.lastGameTimeMs=gameTimeExact;
     colourFilterState.extraMult=screenExtraMult(colourFilterState.extraMult,light,timeStep);
     const {underwaterness,depth:waterDepth}=render.lighting.cameraWater;
     weather.underwaterness=underwaterness;render.lighting.skyWeather.cloudCoverage=weatherStarted?weather.cloudCoverage:0;
     const gl=render.renderer.getContext();
     postEffects.update(postFx?.pass1,postFx?.pass2,{vision:(weapons.vision??null) as VisionMode,extraMult:colourFilterState.extraMult,timeStep,timeMs:gameTimeMs,underwaterness,waterDepth,drawingBufferWidth:gl.drawingBufferWidth,drawingBufferHeight:gl.drawingBufferHeight});}
    // CTimeCycle::m_FogReduction, stepped once a frame with the colours.
    // It moves by one per CTimeCycle::CalcColoursForPoint, once a 30 fps game frame.
    {const frame=gameFrameCounter,steps=Math.min(6,Math.max(0,frame-lastFogFrame));lastFogFrame=frame;
     if(!paused)for(let i=0;i<steps;i++){fogReduction=stepFogReduction(fogReduction,{cameraForwardZ:camera.getWorldDirection(fogReductionForward).y,noRain:cullNoRain()});localLighting.stepExtraColour(50/30);}}
    if(weatherStarted)weatherEffects.update(camera,{rain:weather.rain,wind:weather.wind,windDir:weather.windDir,
      // CClouds::Render draws the rainbow only where the outside can be seen (CGame::CanSeeOutSideFromCurrArea).
      rainbow:render.lighting.area===0?weather.rainbow:0,fov:render.fov,frame:gameFrameCounter,noRain:cullNoRain(),underwater:weather.underwaterness>0,fogReduction},render.lighting.sunTexture.texture,paused||!!navigation?.open||arsenal.open,{width:Math.max(1,elementSize(canvas).width),height:Math.max(1,elementSize(canvas).height)});
    // CClouds::VolumetricCloudsRender: the puffy high clouds, created ahead of the player's vehicle (or the camera). It
    // runs once a 30 fps game frame: creation and the wind drift are per frame, the fader per time step.
    const cloudFrames=Math.floor(elapsed*30)-Math.floor(volumetricCloudElapsed*30);
    if(cloudFrames>0||!volumetricCloudElapsed){const sky=render.lighting.nativeSkyTop,bottom=render.lighting.nativeSkyBottom;
     volumetricClouds.setTexture(render.lighting.sunTexture.extraTexture('cloudhigh'));
     const plane=fleet?.occupiedPlane,ride=plane?plane.body:worldCar?.occupied?worldCar.car.body:undefined;
     const front=ride?new Vector3(0,0,-1).applyQuaternion(new Quaternion().copy(ride.rotation())):camera.getWorldDirection(scratchAim).clone();
     const anchorPos=ride?ride.translation():camera.position;
     const p=sim.player.position;
     volumetricClouds.update({cameraPos:[camera.position.x,-camera.position.z,camera.position.y],playerPos:[p.x,-p.z,p.y],
      anchorPos:[anchorPos.x,-anchorPos.z,anchorPos.y],anchorForward:[front.x,-front.z,front.y],
      skyTop:sky??[0,0,0],skyBottom:bottom??[0,0,0],windDir:[weatherStarted?weather.windDir.x:0,weatherStarted?weather.windDir.y:0],
      timeStep:Math.min(3,Math.max(1,cloudFrames)*50/30),farClip:camera.far,outside:render.lighting.area===0,quality:fxQuality()});
     volumetricCloudElapsed=elapsed;}
    // GetVehicleLightsStatus for every car with a driver (the player, an autopilot, a script driver); a parked car's
    // CAutomobile::PreRender, which sets bLightsOn, is a retail stub, and generated cars start with it off.
    {const hours=Math.floor(sim.timeMinutes/60)%24,minutes=Math.floor(sim.timeMinutes)%60;
     const zone=worldZones?.population?worldZones.population[worldZoneAt(worldZones,[sim.player.position.x,-sim.player.position.z,sim.player.position.y]).zoneInfoIndex]:undefined;
     const gangArea=(zone?.gangStrength?.reduce((a,b)=>a+b,0)??0)>20,foggyness=weatherStarted?weather.foggyness:0,wetRoads=weatherStarted?weather.wetRoads:0;
     // FORCE_ALL_VEHICLE_LIGHTS_OFF: DoVehicleLights returns before anything, for every vehicle.
     const allLightsOff=!!mission?.runtime.game.forceAllVehicleLightsOff;
     // A ridden motorbike uses the same rule with the brightness from its suspension contacts.
     for(const bike of fleet?.bikes??[])bike.lightsOn=!allLightsOff&&!bike.wrecked&&!bike.parkingBrake&&bike.occupied&&!BMX_MODELS.has(bike.modelId)&&vehicleLightsStatus({seed:bike.randomSeed,gangDriverOddSeed:false,gangArea,hours,minutes,foggyness,wetRoads,contactBrightness:bike.contactBrightness(night),camNoRain:cullZones.camNoRain});
     // CVehicle::DoVehicleLights (iOS 0x100485948) keeps vehicleFlags.bLightsOn (lightsFlag): when GetVehicleLightsStatus
     // differs from it, a car with a driver takes the status, a wrecked one keeps the flag, and a parked one never lights
     // by itself and goes dark only once the camera is more than 100 away (|dx| + |dy|). So a car the player leaves at
     // night keeps its lamps, as does one SET_CAR_LIGHTS_ON lit. m_nOverrideLights then: 1 puts the flag out, 2 lights
     // the car whoever drives.
     for(const car of renderCars){
      if(allLightsOff){car.lightsOn=false;continue;}
      const driven=!car.parkingBrake&&(car.occupied||!!car.autopilot&&!car.driverOut);
      if(!car.wrecked&&(driven||car.lightsFlag)){
       const driverModel=occupants.assignedDriverModel(car);
       const driverGang=driveby?.driverOf(car)?.gang??(driverModel===undefined?undefined:pedTypeInfo({pedType:pedestrians?.pedModelStats(driverModel)?.pedType}).gang);
       const status=vehicleLightsStatus({seed:car.randomSeed,gangDriverOddSeed:!car.occupied&&driverGang!==undefined&&car.driverSeedOdd,gangArea,hours,minutes,foggyness,wetRoads,contactBrightness:car.contactBrightness(night),camNoRain:cullZones.camNoRain});
       if(status!==car.lightsFlag){
        if(driven)car.lightsFlag=status;
        else{const at=car.car.body.translation();if(Math.abs(camera.position.x-at.x)+Math.abs(camera.position.z-at.z)>100)car.lightsFlag=false;}
       }
      }
      if(car.overrideLights===1)car.lightsFlag=false;
      car.lightsOn=car.overrideLights===2?!car.wrecked:car.lightsFlag&&!car.wrecked;
     }}
    const skyBottom=render.lighting.nativeSkyBottom;
    {const f=camera.getWorldDirection(scratchAim);
     birdsMesh.frame(birds,gameTimeMs,[camera.position.x,-camera.position.z,camera.position.y],render.lighting.sunTexture.fogTexture,{forward:[f.x,-f.z,f.y],near:camera.near});}
    {
      // CCoronas::Update (CGame::Process), CEntity::PreRender's ProcessLightsForEntity, then CCoronas::Render.
      const cam:[number,number,number]=[camera.position.x,-camera.position.z,camera.position.y],timeStep=Math.min(Math.max(0,elapsed-coronaElapsed)*50,3);coronaElapsed=elapsed;
      coronas.update(timeStep,cam,coronaLookMask(render.glance),(a,b)=>{const from={x:a[0],y:a[2],z:-a[1]},d={x:b[0]-a[0],y:b[2]-a[2],z:-(b[1]-a[1])},l=Math.hypot(d.x,d.y,d.z)||1;
        // CRegisteredCorona::Update's GetIsLineOfSightClear checks buildings only: props and dummies do not hide it.
        return !sim.world.castRay(new RAPIER.Ray(from,{x:d.x/l,y:d.y/l,z:d.z/l}),l,true,RAPIER.QueryFilterFlags.ONLY_FIXED,undefined,undefined,undefined,
          collider=>{const kind=importedScene?.sources.get(collider.handle)?.entityKind;return kind!=='dummy'&&kind!=='object';});});
      const viewfinder=render.firstPerson==='camera'&&!render.fixedCamera;
      const hint=!viewfinder&&(sim.timeMinutes<300||!!weapons.vision);
      let hintFrustumReady=false;
      pickups.setAmbient(render.lighting.nativeObjectAmbient,render.lighting.sunLightMultiplier);
      pickups.render(camera.position,gameTimeMs,viewfinder,hint?point=>{
        // DoPickUpEffects (iOS 0x1001c2a9c): hidden snapshots share one corona when darkness or goggles reveal them.
        if(!hintFrustumReady){
          camera.updateMatrixWorld();
          snapshotHintFrustum.setFromProjectionMatrix(snapshotHintProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
          hintFrustumReady=true;
        }
        if(!snapshotHintFrustum.intersectsSphere(snapshotHintSphere.set(point,.2)))return;
        const red=100+Math.trunc(Math.floor(Math.random()*65536)*50/65536),gb=Math.trunc(Math.fround(red*Math.fround(.7)));
        const size=(Math.sin((gameTimeMs&8191)*.0007666016)+1.7)*3.7;
        coronas.register({id:0x5c2000,color:[red,gb,gb],intensity:255,position:[point.x,-point.z,point.y],size,range:100,coronaType:1},cam);
      }:undefined);
      if(importedScene){
        const frame={timeMs:gameTimeMs,frame:++coronaFrame,dayNightBalance:night,wetRoads:weatherStarted?weather.wetRoads:0,rain:weatherStarted?weather.rain:0,
          spriteBrightness:render.lighting.nativeSpriteBrightness??3,camera:cam,rand:()=>Math.floor(Math.random()*32768),
          sunGlare:(()=>{const core=render.lighting.nativeSunBytes?.core;if(!weatherStarted||!core||render.lighting.area!==0)return undefined;const d=sampleSun(sim.timeMinutes).direction;
            return {amount:weather.sunGlare,vectorToSun:[d.x,-d.z,d.y] as [number,number,number],sunCore:core as [number,number,number]};})()};
        const f=camera.getWorldDirection(scratchAim),lights=nativeTrafficLights(gameTimeMs>>>0).visualCars;
        const trafficFrame={visual:lights,cameraForward:[f.x,-f.z,f.y] as [number,number,number],camera:cam,spriteBrightness:render.lighting.nativeSpriteBrightness??3,spriteSize:render.lighting.nativeSpriteSize??10,
          lightsOnGroundBrightness:render.lighting.nativeLightsOnGroundBrightness??10,trafficLightsBrightness:weatherStarted?weather.trafficLightsBrightness:0};
        // CMovingThings::Update's CPlaneTrails: the three sky planes and their night lights.
        // CMovingThings::Update runs every frame, indoors too, so a trail has no jump after an interior.
        planeTrails.update(gameTimeMs,Math.floor(sim.timeMinutes/60)%24,coronas,cam);
        // CEntity::PreRender: ProcessLightsForEntity, then DisplayActualLight for traffic light models.
        const shinyQuads:ShinyQuad[]=[];
        // CEntity::ProcessLightsForEntity and CTrafficLights::DisplayActualLight skip an entity with m_bRenderDamaged.
        const pointLights:import('./world/nativeEntityLights').EntityPointLight[]=[];
        const pools:import('./world/nativeEntityLights').LightPool[]=[];
        for(const entity of importedScene.litPlacements()){
          if(lightIsDamaged(entity.name,entity.matrix))continue;
          const trafficLight=entity.name!==undefined&&TRAFFIC_LIGHT_MODELS.has(entity.name);
          // The walk sign is part of DisplayActualLight, which a light tipped past up.z 0.96 skips.
          if(trafficLight&&entity.matrix[10]>=.96){const sign=pedSignalQuad(entity,gameTimeMs>>>0,cam);if(sign)shinyQuads.push(sign);}
          processLightsForEntity(entity,frame,coronas,pointLights,pools);
          if(trafficLight)displayActualLight(entity,trafficFrame,coronas,brightLights,pointLights,pools);
        }
        shinyTexts.frame(shinyQuads,render.lighting.sunTexture.extraTexture('handman'));
        if(poolScene!==importedScene||poolCollisionRevision!==importedScene.shadowReceiverRevision){
          lightPools.clear();carLightPoolsTwin.clear();carLightPoolsSingle.clear();pedShadows.clear();scorchShadows.clear();extraCarShadows.clear();scriptShadows.clear();searchlightPools.clear();
          poolScene=importedScene;poolCollisionRevision=importedScene.shadowReceiverRevision;
        }
        // CEntity::CreateEffects / DestroyEffects: the installed scene's particle effects run while it is loaded.
        if((fxScene!==importedScene||fxVersion!==importedScene.effectsVersion)&&worldFx.ready){
          for(const system of sceneFx)system.kill();sceneFx.length=0;fxScene=importedScene;fxVersion=importedScene.effectsVersion;
          for(const p of importedScene.particlePlacements()){const system=worldFx.entityFx(p.name,p.position,Float64Array.from(p.matrix));if(system)sceneFx.push(system);}
        }
        // CFireManager::Update's glow: an additive shad_exp pool over each group of fires, and coronas over strong ones.
        const e=camera.matrixWorld.elements,glow=fireGlow(weapons.fires.fires,cam,{x:e[0],y:-e[2]});
        for(const projectile of weapons.projectiles)if(projectile.weapon===35||projectile.weapon===36){
          const p=projectile.position,missile=missileGlow(projectile.id,[p.x,-p.z,p.y]);glow.pools.push(missile.pool);glow.coronas.push(missile.corona);
        }
        for(const corona of glow.coronas)coronas.register(corona,cam);
        // CAutomobile::PreRender's siren lights: the bars' coronas, and a point light over each car (which the extra
        // player shadows below take up).
        const siren=sirens.update(fleet?.cars??[],{timeMs:gameTimeMs,spriteBrightness:render.lighting.nativeSpriteBrightness??3,lodMultiplier:lodDistMultiplier(),
         cameraForward:trafficFrame.cameraForward});
        for(const corona of siren.coronas)coronas.register(corona,cam);pointLights.push(...siren.pointLights);
        // A lit taxi sign (bTaxiLight): its roof corona and point light.
        const taxi=taxiLights([...(fleet?.cars??[]),...(worldCar&&!fleet?.cars.has(worldCar)?[worldCar]:[])],{spriteBrightness:render.lighting.nativeSpriteBrightness??3,
         lodMultiplier:lodDistMultiplier(),highQuality:fxQuality()==='high'||fxQuality()==='veryHigh'});
        for(const corona of taxi.coronas)coronas.register(corona,cam);pointLights.push(...taxi.pointLights);
    // CHeli::SearchLightCone's corona and ground light (iOS 0x100466dbc, 0x100467360): the flare 15 units from the bulb
    // toward the camera, as big (×20) and bright (×255) as the beam points at the camera to the sixth power; and with
    // the ground light on and the camera within 25 of the spot, an additive shad_exp pool 5 over it, the ellipse's half
    // axes ×1.2 (none past 100), at (1 − 0.04 × that distance) ÷ 2 of (200, 200, 255) and 128.
    {const pools:import('./world/nativeEntityLights').LightPool[]=[];
     searchlightBeams.forEach((beam,i)=>{
      const o=beam.origin,d=beam.cone.direction,to={x:cam[0]-o.x,y:cam[1]-o.y,z:cam[2]-o.z},tl=Math.hypot(to.x,to.y,to.z)||1;
      const facing=Math.max(0,(d.x*to.x+d.y*to.y+d.z*to.z)/tl)**6;
      if(facing>0)coronas.register({id:0x5c0000+534+i,color:[200,200,255],intensity:Math.trunc(facing*255),position:[o.x+to.x/tl*15,o.y+to.y/tl*15,o.z+to.z/tl*15],size:facing*20,range:100,flareType:0,reflection:true,checkObstacles:false,pullTowardsCamera:1.5},cam);
      if(!beam.ground)return;
      const sp=beam.cone.spot,a=beam.cone.axisA,b=beam.cone.axisB,front:[number,number]=[a.x*1.2,a.y*1.2],side:[number,number]=[b.x*1.2,b.y*1.2];
      if(Math.hypot(...front)>=100||Math.hypot(...side)>=100)return;
      const away=Math.hypot(sp.x-cam[0],sp.y-cam[1]);if(away>25)return;
      const k=(1-away*.04)*.5;
      pools.push({id:0x5c1000+i,position:[sp.x,sp.y,sp.z+5],size:0,color:[Math.trunc(k*200),Math.trunc(k*200),Math.trunc(k*255)],intensity:Math.trunc(k*128),maxHeight:15,front,side,maxDistance:25});
     });
     const scene=importedScene;searchlightPools.frame(pools,cam,scene?footprint=>scene.shadowReceivers(footprint):undefined,render.lighting.sunTexture.poolTexture);}
        // DRAW_LIGHT_WITH_RANGE's lights, for this frame.
        const scriptLights=mission?.takeScriptLights()??[];
        localLights.addLights(scriptLights,cam);
        localLights.addLights(pointLights,cam);
        pointLights.push(...scriptLights);
        // Script coronas are reflected in wet roads without an obstacle check. The weapon-shop variant
        // supplies its own native range and camera pull.
        for(const c of mission?.takeScriptCoronas()??[])coronas.register({id:c.id,color:c.color,intensity:255,position:c.position,size:c.size,range:c.range??450,flareType:c.flareType,reflection:true,coronaType:c.coronaType,pullTowardsCamera:c.pullTowardsCamera},cam);
        const scene=importedScene;lightPools.frame([...pools,...glow.pools],cam,footprint=>scene.shadowReceivers(footprint),render.lighting.sunTexture.poolTexture);
        // DoVehicleLights submits directional sources for entities and separate reflection pools for the road.
        const twinPools:import('./world/nativeEntityLights').LightPool[]=[],singlePools:import('./world/nativeEntityLights').LightPool[]=[];
        const front=camera.getWorldDirection(scratchPoolFront),cameraFront={x:cam[0],y:cam[1],front:{x:front.x,y:-front.z}};
        for(const car of renderCars){
          if(!car.lightsOn||!car.car.body.isEnabled())continue;
          const [leftBroken,rightBroken,rearLeftBroken,rearRightBroken]=car.damageState.lights;
          const {position:p,quaternion:q}=car.car.root,f=scratchLampForward.set(0,0,-1).applyQuaternion(q);
          if(car.engineRunning)addVehicleDirectionalLights(localLights,cam,[p.x,-p.z,p.y],[f.x,-f.z,f.y],car.car.root,
           !leftBroken||!rightBroken,(!rearLeftBroken||!rearRightBroken)&&car.brakeLightsActive);
          const d=car.car.nativeFramePosition('headlights');if(!d)continue;
          const rt=scratchLampRight.set(1,0,0).applyQuaternion(q);
          const got=carLightPools({id:car.car.body.handle,position:{x:p.x,y:-p.z,z:p.y},forward:{x:f.x,y:-f.z},right:{x:rt.x,y:-rt.z},dummy:{x:d.x,y:d.y,z:d.z},lamps:[!leftBroken,!rightBroken]},cameraFront);
          twinPools.push(...got.twin);singlePools.push(...got.single);
        }
        // Motorbikes (not the CBmx pedal bikes) light one lamp, DoHeadLightReflectionSingle's 1.25 pool; the quad has two.
        for(const bike of fleet?.bikes??[]){
          if(!bike.lightsOn||!bike.body.isEnabled())continue;
          const {position:p,quaternion:q}=bike.root,f=scratchLampForward.set(0,0,-1).applyQuaternion(q);
          if(bike.engineRunning)addVehicleDirectionalLights(localLights,cam,[p.x,-p.z,p.y],[f.x,-f.z,f.y],bike.root,true,bike.brakeLightsActive);
          const frame=bike.assets.model.frames.find(f=>f.name.toLowerCase()==='headlights');if(!frame)continue;
          const rt=scratchLampRight.set(1,0,0).applyQuaternion(q),quad=bike.modelId===471;
          const got=carLightPools({id:bike.body.handle,position:{x:p.x,y:-p.z,z:p.y},forward:{x:f.x,y:-f.z},right:{x:rt.x,y:-rt.z},dummy:{x:frame.matrix[12],y:frame.matrix[13],z:frame.matrix[14]},lamps:[quad,true],bike:true},cameraFront);
          twinPools.push(...got.twin);singlePools.push(...got.single);
        }
        carLightPoolsTwin.frame(twinPools,cam,footprint=>scene.shadowReceivers(footprint),render.lighting.sunTexture.extraTexture('headlight'));
        carLightPoolsSingle.frame(singlePools,cam,footprint=>scene.shadowReceivers(footprint),render.lighting.sunTexture.extraTexture('headlight1'));
        // CPed::PreRenderAfterTest: every other ped casts StoreShadowForPedObject's `shad_ped` blob (FX quality high:
        // only the player has a real-time shadow).
        const strength=render.lighting.nativeShadowStrength,pedPools:import('./world/nativeEntityLights').LightPool[]=[];
        if(strength&&pedestrians){
          const d=sampleSun(sim.timeMinutes).direction,sun:[number,number,number]=[d.x,-d.z,d.y];
          for(const {id,root} of pedestrians.shadowCasters()){const pool=pedShadowPool(id,[root.x,-root.z,root.y],cam,sun,strength);if(pool)pedPools.push(pool);}
        }
        // Below high FX quality the player has no real-time shadow: on foot he casts the same blob (DrawDummyShadow).
        if(strength&&!playerRealTimeShadow()&&!render.vehicleView&&render.nativeCharacter?.root.visible){
          const d=sampleSun(sim.timeMinutes).direction,root=render.nativeCharacter.shadowPosition();
          const pool=pedShadowPool(PLAYER_SHADOW_ID,[root.x,-root.z,root.y],cam,[d.x,-d.z,d.y],strength);if(pool)pedPools.push(pool);
        }
        pedShadows.frame(pedPools,cam,footprint=>scene.shadowReceivers(footprint),render.lighting.sunTexture.extraTexture('shad_ped'));
        // CShadows::RenderExtraPlayerShadows: the player's car under street lamps (never the RC Bandit).
        const carPools:import('./world/nativeEntityLights').LightPool[]=[];
        if(strength&&worldCar?.occupied&&worldCar.modelId!==441){
          const b=worldCar.car.body,t=b.translation(),r=b.rotation(),q=new Quaternion(r.x,r.y,r.z,r.w),f=new Vector3(0,0,-1).applyQuaternion(q),rt=new Vector3(1,0,0).applyQuaternion(q),up=new Vector3(0,1,0).applyQuaternion(q),bounds=worldCar.assets.collision.bounds;
          const at:[number,number,number]=[t.x,-t.z,t.y];
          carPools.push(...extraPlayerShadows({position:at,forward:[f.x,-f.z],right:[rt.x,-rt.z],upZ:up.y,boundsMin:bounds.min as [number,number,number],boundsMax:bounds.max as [number,number,number]},at,pointLights,strength));
        }
        extraCarShadows.frame(carPools,cam,footprint=>scene.shadowReceivers(footprint),render.lighting.sunTexture.extraTexture('shad_car'));
        scorchShadows.frame(scorches.pools(gameTimeMs),cam,footprint=>scene.shadowReceivers(footprint),render.lighting.sunTexture.extraTexture('shad_heli'));
        if(scriptShadowFrameAt!==gameTimeMs){scriptShadowFrameAt=gameTimeMs;scriptShadowFrame=mission?.takeScriptShadows()??[];}
        scriptShadows.frame(scriptShadowFrame,cam,footprint=>scene.shadowReceivers(footprint),name=>name==='shad_exp'?render.lighting.sunTexture.poolTexture:render.lighting.sunTexture.extraTexture(name));
      }
      worldCoronas.frame(camera,coronas,render.lighting.sunTexture.texture,weatherStarted?weather.foggyness:0,GAME_CAMERA_FOV,type=>render.lighting.sunTexture.extraTexture(CORONA_TEXTURE_NAMES[type]??''));
      // RenderScene's CCoronas::RenderReflections on wet roads.
      {
        const wet=weatherStarted&&render.lighting.area===0?weather.wetRoads:0;
        // CWorld::FindGroundZFor3DCoord: a vertical line down to z = -1000 through buildings; the lamps within reach are
        // objects by then, so the line passes through them.
        const reflections=nativeCoronaReflections(coronas,wet,coronaFrame,cam,q=>{
          const hit=sim.world.castRay(new RAPIER.Ray({x:q[0],y:q[2],z:-q[1]},{x:0,y:-1,z:0}),q[2]+1000,true,RAPIER.QueryFilterFlags.ONLY_FIXED,undefined,undefined,undefined,
            collider=>{const kind=importedScene?.sources.get(collider.handle)?.entityKind;return kind!=='dummy'&&kind!=='object';});
          return hit?q[2]-hit.timeOfImpact:undefined;
        });
        coronaReflectionCandidates=reflections.length;
        coronaReflections.frame(camera,reflections,wet,render.lighting.sunTexture.extraTexture('coronareflect'));
      }
      // CCoronas::Render's flare pass for the sun's corona (id 2). CWorld::ProcessLineOfSight from it to the camera
      // tests vehicles and peds only, so CJ or a car between them takes the flare away.
      {
        const sun=render.lighting.sunCoronas.corona,bytes=render.lighting.nativeSunBytes?.corona;let sprites:FlareSprite[]=[];flareSun=null;worldFlareSprites=0;
        const blocked=(position:Vector3)=>{
          const length=flareRay.copy(camera.position).sub(position).length();if(!(length>1e-3))return false;flareRay.divideScalar(length);
          return !!sim.world.castRay(new RAPIER.Ray(position,flareRay),length,false,RAPIER.QueryFilterFlags.EXCLUDE_FIXED|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,undefined,
            collider=>!importedScene?.sources.has(collider.handle)&&scriptObjectViews?.objectForCollider(collider.handle)===undefined);
        };
        if(sun&&bytes&&sun.intensity>0){
          const screen=projectCorona(camera,sun.position,1,1,GAME_CAMERA_FOV);
          if(screen&&!blocked(sun.position)){flareSun=[screen.x*2-1,1-screen.y*2];sprites=coronaFlares(FLARE.sun,flareSun,bytes,sun.intensity);}
        }
        for(const c of coronas.coronas){
          if(!c.id||!c.faded||!c.flareType)continue;const position=new Vector3(c.position[0],c.position[2],-c.position[1]),screen=projectCorona(camera,position,1,1,GAME_CAMERA_FOV);
          if(!screen||screen.depth>=c.farClip||blocked(position))continue;
          const flare=coronaFlares(c.flareType,[screen.x*2-1,1-screen.y*2],c.color,c.faded);worldFlareSprites+=flare.length;sprites.push(...flare);
        }
        coronaFlaresMesh.frame(sprites,render.renderer.getDrawingBufferSize(flareRaster),render.lighting.sunTexture.texture);
      }
      // CTaskSimpleJetPack::RenderJetPack: the pack follows the ped's arm bone, and DoJetPackEffect keeps a `jetpack`
      // flame on each jet ball, at the thrust's key time.
      {
        const pack=sim.jetPack;
        {const jetFrame=gameFrameCounter,due=jetFrame!==lastJetPackFrame;lastJetPackFrame=jetFrame;
         jetPackView.frame(render.nativeCharacter?.hand(JETPACK_BONE),pack,sim.player.heading-Math.PI,gameTimeMs,pack&&!sim.player.grounded?pack.heading:sim.player.heading-Math.PI,due);}
        render.nativeCharacter?.setLegSwing(pack&&!sim.player.grounded?{fwd:pack.legSwingFwd,side:pack.legSwingSide}:undefined);
        const matrices=pack?jetPackView.ballMatrices():[];
        matrices.forEach((matrix,i)=>{
          const e=jetNativeMatrix.multiplyMatrices(jetToNative,matrix).elements;
          const fx=Float64Array.of(e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10],e[12],e[13],e[14]);
          let system=jetFlames[i];
          if(!system||system.destroyed){system=jetFlames[i]=worldFx.entityFx('jetpack',[0,0,0],fx);system?.setLocalParticles(true);system?.copyParentMatrix();}
          if(!system)return;
          system.setMatrix(fx);system.setOffsetPos(...JETBALL_OFFSET);system.setConstTime(true,pack!.fxKeyTime);
        });
        if(!matrices.length&&jetFlames.some(f=>f)){for(const system of jetFlames)system?.kill();jetFlames.length=0;}
      }
      if(fleet)for(const group of [fleet.cars,fleet.bikes,fleet.boats,fleet.planes,fleet.trains]){
       for(const vehicle of group)showVehicleForArea(vehicle,render.lighting.area);
      }
      // CEntryExitManager::Update's marker pass, C3dMarkers::Update (CSpecialFX::Update), then C3dMarkers::Render.
      if(markersMesh.ready){
        // SET_ALWAYS_DRAW_3D_MARKERS: C3dMarkers::ForceRender, which lifts the 150-unit limit.
        markers3d.ignoreRenderLimit=!!mission?.runtime.game.alwaysDraw3dMarkers;
        const p=sim.player.position,f=camera.getWorldDirection(scratchAim);
        markerFrustum.setFromProjectionMatrix(markerProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
        const visible=(q:readonly [number,number,number],radius:number)=>markerFrustum.intersectsSphere(markerSphere.set(markerPoint.set(q[0],q[2],-q[1]),radius));
        const ctx:Marker3dContext={player:[p.x,-p.z,p.y+1],timeMs:gameTimeMs,timeStep,radius:markersMesh.radius,roofAt:a=>{
          const hit=sim.world.castRay(new RAPIER.Ray({x:a[0],y:a[2],z:-a[1]},{x:0,y:1,z:0}),1.5,true,RAPIER.QueryFilterFlags.ONLY_FIXED);return hit?a[2]+hit.timeOfImpact:undefined;},
          // FindGroundZFor3DCoord's vertical line against the world's fixed collision; a streamed-out spot has none, which
          // stands in for CColStore::HasCollisionLoaded.
          groundZ:(x,y,z)=>markerGround(x,y,z),collisionLoaded:(x,y)=>markerGround(x,y,1000)!==undefined,
          waterNoWaves:(x,y)=>render.lighting.water.levels?.levelNoWaves(x,y)};
        if(entryExits&&!interiorTransfer)for(const {enex,position} of entryExits.markers(cam,[f.x,-f.z],render.lighting.area,Math.floor(sim.timeMinutes/60)%24,q=>visible(q,1),playerControlsDisabled()))
          markers3d.placeMarkerCone(enex.index+1,position,2,255,255,0,255,1024,1,5,false,cam,ctx);
        // CRadar::Draw3dMarkers (from CHud::Draw, not in widescreen): cones over blipped things, cylinders at contact points.
        if(mission&&!mission.runtime.game.widescreenOn)for(const m of mission.radarMarkers(render.lighting.area!==0)){
          if(m.kind==='cone')markers3d.placeMarkerCone(m.id,m.position,m.size,m.colour[0],m.colour[1],m.colour[2],255,1024,.2,5,true,cam,ctx);
          else markers3d.placeMarkerSet(m.id,MARKER3D.cylinder,m.position,m.size,m.colour[0],m.colour[1],m.colour[2],228,2048,.2,ctx);
        }
        // CTheScripts::HighlightImportantArea's CShadows::RenderIndicatorShadow: three red cylinders at the area's centre.
        if(mission)for(const h of mission.highlightedAreas()){
          const z=h.z??markerGround(h.x,h.y,1000);if(z===undefined)continue;
          // DRAW_SPHERE: one cylinder, as DrawScriptSpheres places its own.
          if(h.sphere){markers3d.placeMarkerSet(h.id,MARKER3D.cylinder,[h.x,h.y,z],h.halfX,255,0,0,228,2048,.1,ctx);continue;}
          for(const mult of [.8,.9,1])markers3d.placeMarkerSet(h.id,MARKER3D.cylinder,[h.x,h.y,z],h.halfX*mult,255,0,0,255,2048,.2,ctx);
        }
        // CTheScripts::DrawScriptSpheres (0x4810E0): every sphere ADD_SPHERE made, a red cylinder of its radius.
        if(mission)for(const s of mission.runtime.game.scriptSpheres.active)markers3d.placeMarkerSet(s.id,MARKER3D.cylinder,[s.position.x,s.position.y,s.position.z],s.radius,255,0,0,228,2048,.1,ctx);
        debugMarkers.forEach((q,i)=>markers3d.placeMarkerCone(0x10000+i,q,2,255,255,0,255,1024,1,5,false,cam,ctx));
        // CCheckpoints::Render: the script's race tubes and rings, placed as markers each frame.
        mission?.runtime.game.checkpoints.markers.render(markers3d,ctx,(x,y)=>render.lighting.water.levels?.levelNoWaves(x,y));
        markers3d.update(timeStep);markersMesh.frame([...markers3d.drawUserMarkers(),...markers3d.render(visible)],camera);markersMesh.frameArrows(markers3d.drawDirectionArrows());
      }
      // CEntity::CreateRwObject's CTagManager::ResetAlpha for a newly installed scene's tags.
      if(importedScene&&tagManager&&tagScene!==importedScene){for(const key of importedScene.tagKeys())importedScene.setTagAlpha(key,tagManager.alpha(key));tagScene=importedScene;}
      // CMovingThings::Render_BeforeClouds.
      trailsMesh.frame(render.lighting.area===0&&render.lighting.nativeSkyBottom?planeTrails.render(render.lighting.nativeSkyBottom,{cloudCoverage:weatherStarted?weather.cloudCoverage:0,foggyness:weatherStarted?weather.foggyness:0,rain:weatherStarted?weather.rain:0},gameTimeMs):[]);
      // CSpecialFX::Update's CBulletTraces::Update, then CBulletTraces::Render.
      bulletTraces.update(gameTimeMs);bulletTracesMesh.frame(bulletTraces.geometry(camera.position));
      streaksMesh.frame(streaks.geometry());
      // CSpecialFX::Render: CBrightLights before the markers.
      brightMesh.frame(brightLights.render(()=>Math.floor(Math.random()*32768)),camera);
      // RenderScene's CCoronas::RenderSunReflection, before the water.
      {
        const sun=sampleSun(sim.timeMinutes).direction,bytes=render.lighting.nativeSunBytes;
        sunReflectionMesh.frame(bytes&&render.lighting.area===0?sunReflection({toSun:[sun.x,-sun.z,sun.y],camera:cam,cloudCoverage:weatherStarted?weather.cloudCoverage:0,foggyness:weatherStarted?weather.foggyness:0,
          wind:weatherStarted?weather.wind:0,sunCore:bytes.core,sunCorona:bytes.corona,timeMs:gameTimeMs}):undefined,render.lighting.sunTexture.extraTexture('coronaheadlightline'));
      }
    }
    movingFog.frame(Math.floor(elapsed*1000),camera,weatherStarted&&skyBottom?{foggynessSF:weather.foggynessSF,outside:render.lighting.area===0,noRain:cullNoRain(),underwaterness:weather.underwaterness,skyBottom}:undefined,render.lighting.sunTexture.fogTexture,paused||!!navigation?.open||arsenal.open);
    for(const bike of fleet?.bikes??[])bike.setLighting(nativeObjectAmbient,sunLightMultiplier,night,localLights,nativeWorldAmbient);
    for(const boat of fleet?.boats??[])boat.setLighting(nativeObjectAmbient,sunLightMultiplier,night,localLights,nativeWorldAmbient);
    for(const plane of fleet?.planes??[])plane.setLighting(nativeObjectAmbient,sunLightMultiplier,night,localLights,nativeWorldAmbient);
    for(const train of fleet?.trains??[])train.setLighting(nativeObjectAmbient,sunLightMultiplier,night,localLights,nativeWorldAmbient);
    scriptObjectViews?.setLighting(nativeWorldAmbient,nativeObjectAmbient,sunLightMultiplier,night,localLights);
    for(const bike of fleet?.bikes??[])bike.setViewDistance(bike.root.position.distanceToSquared(camera.position),1);
    for(const car of renderCars){car.car.setViewDistance(car.car.root.position.distanceToSquared(camera.position),1);car.setLighting(nativeWorldAmbient,nativeObjectAmbient,sunLightMultiplier,night,localLights);}
    // CWaterCannons::Render: the crossed quads of the live sections, and the splash where the jet meets a surface.
    {const f=camera.getWorldDirection(new Vector3());
     const g=waterCannon.renderGeometry({cameraForward:{x:f.x,y:-f.z,z:f.y},random:Math.random,lineOfSight:(a,b)=>{
      const A={x:a.x,y:a.z,z:-a.y},d={x:b.x-a.x,y:b.z-a.z,z:-(b.y-a.y)},len=Math.hypot(d.x,d.y,d.z);if(len<1e-6)return undefined;
      const hit=sim.world.castRayAndGetNormal(new RAPIER.Ray(A,{x:d.x/len,y:d.y/len,z:d.z/len}),len,true,RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
      if(!hit)return undefined;const t=hit.timeOfImpact,P={x:A.x+d.x/len*t,y:A.y+d.y/len*t,z:A.z+d.z/len*t};
      return {point:{x:P.x,y:-P.z,z:P.y},normal:{x:hit.normal.x,y:-hit.normal.z,z:hit.normal.y}};}});
     const positions:number[]=[];for(let i=0;i<g.positions.length;i+=3)positions.push(g.positions[i],g.positions[i+2],-g.positions[i+1]);
     waterCannonMesh.frame({positions,colors:g.colors});
     if(g.splash)worldFx.waterCannon.splash([g.splash.point.x,g.splash.point.y,g.splash.point.z],[g.splash.normal.x,g.splash.normal.y,g.splash.normal.z],1000/60,Math.random);
     // The fire engines' cannons, drawn the same way.
     const npcPositions:number[]=[],npcColors:number[]=[];
     for(const cannon of npcCannons.values()){
      const n=cannon.renderGeometry({cameraForward:{x:f.x,y:-f.z,z:f.y},random:Math.random,lineOfSight:(a,b)=>{
       const A={x:a.x,y:a.z,z:-a.y},d={x:b.x-a.x,y:b.z-a.z,z:-(b.y-a.y)},len=Math.hypot(d.x,d.y,d.z);if(len<1e-6)return undefined;
       const hit=sim.world.castRayAndGetNormal(new RAPIER.Ray(A,{x:d.x/len,y:d.y/len,z:d.z/len}),len,true,RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
       if(!hit)return undefined;const t=hit.timeOfImpact,P={x:A.x+d.x/len*t,y:A.y+d.y/len*t,z:A.z+d.z/len*t};
       return {point:{x:P.x,y:-P.z,z:P.y},normal:{x:hit.normal.x,y:-hit.normal.z,z:hit.normal.y}};}});
      for(let i=0;i<n.positions.length;i+=3)npcPositions.push(n.positions[i],n.positions[i+2],-n.positions[i+1]);
      npcColors.push(...n.colors);
      if(n.splash)worldFx.waterCannon.splash([n.splash.point.x,n.splash.point.y,n.splash.point.z],[n.splash.normal.x,n.splash.normal.y,n.splash.normal.z],1000/60,Math.random);
     }
     npcCannonMesh.frame({positions:npcPositions,colors:npcColors});}
    // CVehicle::DoHeadLightBeam: the lit headlights' fans, for the cars whose lights are on.
    searchlightBeamsMesh.frame(searchlightBeams,{x:camera.position.x,y:-camera.position.z,z:camera.position.y});
    pedestrians?.setLighting(nativeWorldAmbient,nativeObjectAmbient,sunLightMultiplier,night,localLights);
    occupants.setLighting(nativeWorldAmbient,nativeObjectAmbient,sunLightMultiplier,night,localLights);
    headlightBeams.frame([...(fleet?.cars??[])].some(car=>car.lightsOn)?[...(fleet?.cars??[])].filter(car=>car.lightsOn&&car.car.body.isEnabled()).map(car=>{const p=car.car.body.translation(),r=car.car.body.rotation(),d=car.car.nativeFramePosition('headlights');return {position:{x:p.x,y:p.y,z:p.z},rotation:{x:r.x,y:r.y,z:r.z,w:r.w},dummy:d?{x:d.x,y:d.y,z:d.z}:undefined,broken:[car.damageState.lights[0],car.damageState.lights[1]] as [boolean,boolean],tilt:car.modelId===530?.5:.15};}):[],{x:camera.position.x,y:camera.position.y,z:camera.position.z});
    // CCustomBuildingRenderer::Update steps its counter once a 30 fps game frame (CGame::Process).
    importedScene?.setTime(sim.timeMinutes,nativeWorldAmbient,sunLightMultiplier,nativeObjectAmbient,gameFrameCounter);
    // CWeather::Wind drives grass bending (Windyness itself follows the reVC categories; see docs/research/NATIVE_WEATHER.md).
    // COcclusion::ProcessBeforeRendering: this frame's active occluders before the visibility pass culls behind them.
    occlusion.processBeforeRendering(occlusionCamera(),render.lighting.area===0);
    // CRenderer::ConstructRenderList's tunnel switches from CCullZones::FindTunnelAttributesForCoors at the camera.
    // CPlantMgr::Update runs once a 30 fps game frame.
    const plantFrame=gameFrameCounter,plantDue=plantFrame!==lastPlantFrame;lastPlantFrame=plantFrame;
    if(!paused&&plantDue)swimEffects();
    render.terrainRoot=importedScene?.root;
    importedScene?.updateView(camera,render.lighting.lowLodScale,{milliseconds:Math.floor(elapsed*1000)>>>0,wind:weatherStarted?weather.windClipped:0,seed:0},!paused&&plantDue,cullZones.renderTunnels([camera.position.x,-camera.position.z,camera.position.y]));
  };
  const disposeWater=bindLocalWater(hud.element,render.lighting.water);
  const disposeSunTexture=bindLocalSunTexture(hud.element,render.lighting.sunTexture);
  sim.sunCollisionEligible=handle=>importedScene?.sources.get(handle)?.entityKind!=='dummy';
  // TheCamera::CalculateGroundHeight(ENTITY_BB_TOP) for the jetpack's climb fade: what is under the flier.
  // CTaskSimpleJetPack::DropJetPack: CPickups::GenerateNewOne leaves the pack beside the player.
  // CPickups::CreatePickupCoorsCloseToCoors is unreversed, so it goes two units in front of him, clear of his reach.
  sim.onJetPackDropped=position=>{
    const x=position.x+Math.sin(sim.player.heading)*2,z=position.z+Math.cos(sim.player.heading)*2;
    pickups.generate({id:`jetpack:${Date.now()}`,command:'GENERATED',section:'jetpack',offset:0,
      modelId:370,model:'jetpack',dictionary:'jetpack',type:PICKUP_TYPE.onceTimeoutSlow,category:'jetpack',ammo:0,
      position:[x,-z,position.y+1]});
  };
  // TheCamera.CalculateGroundHeight(ENTITY_BB_TOP): a line down from z = 1000 at the camera's x, y, cached until the
  // camera moves 20 units, a miss keeping the last height. It returns the hit model's bounding-box top; the hit point
  // stands in here.
  let jetGround:{x:number;z:number;height:number}|undefined;
  sim.jetGroundHeight=position=>{
    const c=render.camera.position;
    if(!jetGround||Math.hypot(c.x-jetGround.x,c.z-jetGround.z)>20){
     const hit=sim.world.castRay(new RAPIER.Ray({x:c.x,y:1000,z:c.z},{x:0,y:-1,z:0}),2000,true,RAPIER.QueryFilterFlags.ONLY_FIXED,undefined,sim.playerCollider);
     if(hit)jetGround={x:c.x,z:c.z,height:1000-hit.timeOfImpact};
    }
    return jetGround?.height??position.z-2;
  };
  // CTaskSimpleClimb::ScanToGrabSectorList's entities: buildings, static objects without infinite mass (object.dat's
  // hanging response, CObjectData::SetObjectData) and vehicles. Peds and loose objects are never scanned.
  sim.climbWorld=rapierClimbWorld(sim.world,{
   kind:collider=>{
    const body=collider.parent();if(!body||collider.handle===sim.playerCollider.handle)return undefined;
    if(!body.isFixed()){
     for(const car of fleet?.cars??[])if(car.car.body.handle===body.handle)return 'vehicle';
     for(const vehicle of [...fleet?.bikes??[],...fleet?.boats??[],...fleet?.planes??[]])if(vehicle.body.handle===body.handle)return 'vehicle';
     return undefined;
    }
    const source=importedScene?.sources.get(collider.handle);
    if(source?.entityKind!=='dummy'&&source?.entityKind!=='object')return 'building';
    return (localObjectDefs??resolvedObjectDefs)?.get(source.modelName.toLowerCase())?.values.specialCollisionResponse===8?undefined:'object';
   },
   source:collider=>importedScene?.sources.get(collider.handle)?.source,
   climbable:()=>surfaceClimbable,
  });
  const disposeObjectData=import.meta.env.DEV?bindLocalObjectData(hud.element,sim.imported,definitions=>{
    if(!importedScene)throw new Error('Wait for the imported scene to finish loading.');
    localObjectDefs=definitions;applySceneObjectData();
  }):undefined;
  // Shipped object definitions classify fixed collision (notably sun-halo
  // dummies) until a local upload overrides them for the session.
  // (Loaded below, after the page-lifecycle flags.)
  function applySceneObjectData(){
   if(!importedScene||!alive)return;
   if(localObjectDefs){importedScene.setObjectData(localObjectDefs);return;}
   void defaultObjectDefs.then(defs=>{if(alive&&defs&&!localObjectDefs)importedScene?.setObjectData(defs);});
  }
  // CWeather drives the playable world's timecycle; the lighting menu forces or releases it.
  // CCullZones: the IPL `cull` zones. Rain is off in interiors and wherever the camera's or the player's zone is
  // no-rain (CamNoRain, PlayerNoRain).
  const cullZones=new NativeCullZones();
  const cullNoRain=()=>render.lighting.area!==0||cullZones.camNoRain||cullZones.playerNoRain;
  const weather=new NativeWeather(),weatherCameraForward=new Vector3();let weatherStarted=false;
  scriptCars.weatherRegion=()=>weather.region;
  const localLighting = new LocalTimecycle(), disposeLighting = bindLocalLighting(hud.element,localLighting,walkDemo?value=>{if(value<0)weather.releaseWeather();else weather.forceWeatherNow(value);localLighting.setWeatherState(weather.state());}:undefined);
  const roadsigns=new NativeRoadsigns(render.scene),occlusion=new NativeOcclusion(),postEffects=new NativePostEffects(render.scene),volumetricClouds=new NativeVolumetricClouds(render.scene),escalators=new NativeEscalators(render.scene),weatherEffects=new NativeWeatherEffects(render.scene),
  /** CPostEffects s_ExtraMult (0.35 at rest), crept toward the player's lighting from the collision surface. */
  colourFilterState={extraMult:SCREEN_EXTRA_MULT_INITIAL,lastGameTimeMs:0},
  /** CalcScreenCoors' camera: the renderer's view, the projection's half-angle tangents and the canvas in pixels. */
  occlusionCamera=():OcclusionCamera=>{const cam=render.camera,m=cam.matrixWorldInverse.elements,p=cam.projectionMatrix.elements,canvas=render.renderer.domElement;
    return {position:[cam.position.x,-cam.position.z,cam.position.y],view:q=>{const x=q[0],y=q[2],z=-q[1];return {x:m[0]*x+m[4]*y+m[8]*z+m[12],y:m[1]*x+m[5]*y+m[9]*z+m[13],z:-(m[2]*x+m[6]*y+m[10]*z+m[14])};},tanHalfWidth:1/p[0],tanHalfHeight:1/p[5],width:Math.max(1,elementSize(canvas).width),height:Math.max(1,elementSize(canvas).height),fov:render.fov};},movingFog=new NativeMovingFog(render.scene),birdsMesh=new NativeBirdsMesh(render.scene);
  /** CCoronas for the world's 2d effect lights, and the frame clock their flashing reads. */
  const coronaReflections=new NativeCoronaReflections(render.scene);let coronaReflectionCandidates=0;
  const coronaFlaresMesh=new NativeCoronaFlaresMesh(render.scene),flareRaster=new Vector2(),flareRay=new Vector3();let flareSun:[number,number]|null=null,worldFlareSprites=0;
  const coronas=new NativeCoronas(),worldCoronas=new NativeWorldCoronas(render.scene),lightPools=new NativeLightPools(render.scene);let coronaFrame=0,coronaElapsed=0,volumetricCloudElapsed=0,escalatorElapsed=0,escalatorVersion=-1,escalatorScene:unknown,poolScene:unknown,poolCollisionRevision=-1;
  /** C3dMarkers and its diamond_3 instances; `debugMarkers` are cones a test places every frame. */
  const markers3d=new Native3dMarkers(),markersMesh=new Native3dMarkersMesh(render.scene),debugMarkers:[number,number,number][]=[];
  /** FindPlayerCoors for CCheckpoints, in native axes. */
  const checkpointPlayer=():[number,number,number]=>{const p=sim.player.position;return [p.x,-p.z,p.y];};
  /** The fixed collision's height under a native point, looking down from it; nothing where none has streamed in. */
  const markerGround=(x:number,y:number,z:number)=>{const hit=sim.world.castRay(new RAPIER.Ray({x,y:z,z:-y},{x:0,y:-1,z:0}),z+1000,true,RAPIER.QueryFilterFlags.ONLY_FIXED);return hit?z-hit.timeOfImpact:undefined;};
  /** CPlaneTrails' distant planes. */
  const planeTrails=new NativePlaneTrails(),trailsMesh=new NativePlaneTrailsMesh(render.scene);
  /** CBrightLights (traffic light lenses) and the sun's sea reflection. */
  const brightLights=new NativeBrightLights(),brightMesh=new NativeBrightLightsMesh(render.scene),sunReflectionMesh=new NativeSunReflection(render.scene);
  const markerFrustum=new Frustum(),markerProjection=new Matrix4(),markerSphere=new Sphere(),markerPoint=new Vector3();
  const snapshotHintFrustum=new Frustum(),snapshotHintProjection=new Matrix4(),snapshotHintSphere=new Sphere();
  void afterStartPackage.then(()=>markersMesh.load(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href));
  const jetPackView=new NativeJetPackView(),jetFlames:(ReturnType<WorldFx['entityFx']>|undefined)[]=[];
  const jetToNative=new Matrix4().makeRotationX(Math.PI/2),jetNativeMatrix=new Matrix4();
  void afterStartPackage.then(()=>jetPackView.load(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href));
  /** The FX systems of the installed scene's 2d effect particles. */
  const sceneFx:{kill():void}[]=[];let fxScene:unknown,fxVersion=-1;
  let fogReduction=0;const fogReductionForward=new Vector3();
  render.lighting.nativeTimecycle = (minutes,position,lightsMult,underwaterness) => visionLighting(localLighting.sample(minutes,position,lightsMult,fogReduction,underwaterness),weapons.vision??null);
  const sound = new AudioSystem();
  // Mission dialogue streams bank by bank as missions load their lines (audio/ScriptSpeech.ts).
  sound.useScriptSpeech(new URL(`${import.meta.env.BASE_URL}play/audio/script/`,location.href).href);
  sound.useStreamTracks(new URL(`${import.meta.env.BASE_URL}play/audio/streams/`,location.href).href);
  const ambience=new NativeAmbienceTracks(sound.ambienceTracks);
  /** TheCamera's m_fDistanceToWater and m_fHeightOfNearestWater (CWaterLevel::FindNearestWaterAndItsFlow, from
   * PreRenderWater), for the sea's ambience and the birds; and the iOS port's 30 s hold on the ambience from a cutscene
   * or beat track's preload (its PreloadCutsceneTrack's flag, against the OS clock). */
  let cameraWater={distance:1e7,height:0},cameraWaterFrame=-1,ambienceHeldUntil=-Infinity;
  // CJ's pain cries in his PAIN_A voice, as the damage, the fall and the fire say them.
  sim.onPlayerPain=context=>{if(mission?.pedSpeechAllowed()!==false)sound.nativeEngine?.playerPain(context);};
  /** Each streamed window carries the same vegetation package; it is parsed once. */
  const readSceneVegetationOnce=sceneVegetationReader();
  // The sample fallback for combat sounds (banks 52 and 143) only plays without the native engine, which loads the
  // same two banks itself: fetch it only if the engine could not load, instead of downloading them twice.
  // The engine's banks (about 5 MB) are needed once play starts, not to show the menu: download them after the start
  // package has arrived instead of alongside it.
  void afterMenuReady.then(()=>sound.loadNativeAudio(new URL(`${import.meta.env.BASE_URL}play/audio/`,location.href).href)).then(loaded=>{if(!loaded)void sound.loadNativeCombat(new URL(`${import.meta.env.BASE_URL}play/audio/`,location.href).href);
   // The radio waits while a beat track holds the stream (GetBeatTrackStatus), and its name shows when it comes back;
   // it starts as the ambience track lets it (CAERadioTrackManager::StartRadio).
   const engine=sound.nativeEngine;if(engine){engine.beatTrackStatus=()=>mission?.runtime.game.cutsceneTrack.reportedStatus??0;engine.onRadioName=label=>hud.radioName(label);engine.ambience=ambience;}});
  const hornInput=new NativeHornInput();sound.setPlayer(()=>({...sim.player.position,y:sim.player.position.y+1}));
  sound.reset(sim);
  // Open the (suspended) output device while the menu waits, not inside the click that starts play.
  if(typeof requestIdleCallback==='function')requestIdleCallback(()=>sound.prepare(),{timeout:4000});else setTimeout(()=>sound.prepare(),1000);
  const mapAllowed=()=>!(mission?.runtime.game.widescreenOn&&!mission.runtime.game.allowPauseInWidescreen);
  if(navigation){navigation.canOpen=()=>(!paused||mapFromPause)&&!arsenal.open&&mapAllowed();navigation.onLetter=letter=>input.onLetter?.(letter);}
  hud.bindAudio(sound.settings, settings => sound.setSettings(settings));
  // The PC original's frame limiter (on by default): display frames pace at 30 a second over the 60 Hz simulation.
  const display=readDisplaySettings(),pacer:FramePacer={lastDrawn:0};
  // The Display settings' Radar (FrontEndMenuManager.m_nRadarMode) is the HUD radar's.
  const displayChanged=(settings:DisplaySettings)=>{Object.assign(display,settings);saveDisplaySettings(display);navigation?.setRadarMode(display.radarMode);};
  hud.bindDisplay(display,displayChanged);navigation?.setRadarMode(display.radarMode);
  // Apply the same 60 ms catch-up limit to every touch session. Desktop retains the 100 ms default.
  const clock = new FixedClock(touchScreen?NATIVE_MAX_FRAME_SECONDS:undefined);
  let paused = true, started = false, last = performance.now(), elapsed = 0, frame = 0, alive = true;
  let mapFromPause=false, graphicsLost=false, menuLoading=false, playUnavailable=false;
  /** One faulting population system must not freeze the frame: its step is skipped, the fault logged once per
   * message and counted for the dev state, and the player, world and renderer keep running. */
  const subsystemFaults=new Map<string,number>();
  /** Cumulative milliseconds per frame-loop section, for the dev state (divide by frames for averages). */
  const frameProfile={frames:0,population:0,steps:0,stepTraffic:0,stepPeds:0,stepPlayer:0,between:0,render:0};
  const guard=(name:string,run:()=>void)=>{try{run();}catch(error){const message=`${name}: ${error instanceof Error?error.message:String(error)}`;const count=(subsystemFaults.get(message)??0)+1;subsystemFaults.set(message,count);if(count===1)console.error(`Subsystem fault (further repeats are counted, not logged): ${message}`,error);}};
  /** `?perf=1` overlay: frame EMA + renderer counters at 2Hz, no per-frame DOM cost. */
  const perfOverlay = import.meta.env.DEV && parameters.has('perf') ? (()=>{const el=document.createElement('div');el.style.cssText='position:fixed;left:8px;bottom:8px;z-index:99;background:rgba(0,0,0,.65);color:#0f0;font:11px/1.4 monospace;padding:6px 8px;border-radius:4px;pointer-events:none;white-space:pre';document.body.append(el);return el;})() : undefined;
  let perfFrameMs = 0, perfLastUpdate = 0;
  /** Post-step ground sample reused for the next tick's sprint gate (1 tick stale, 16ms); audio uses the fresh sample. Halves foot raycasts. */
  let lastGround: ReturnType<typeof import('./simulation/nativeContactLighting').sampleNativeGroundLighting> | undefined;
  let localObjectDefs:ReadonlyMap<string,import('./assets/objectData').ObjectDataRecord>|undefined;
  const defaultObjectDefs=(async()=>{
   await afterStartPackage;
   try{
    const [{openStaticWorld},{readObjectData,indexObjectData}]=await Promise.all([import('./assets/staticWorldArchive'),import('./assets/objectData')]);
    const source=await openStaticWorld(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href);
    const found=source.manifest.resources.find(r=>r.path==='object.dat');
    if(!found||!alive)return undefined;
    return indexObjectData(readObjectData(await (await source.resource(found)).text()));
   }catch{return undefined;}
  })();
  void defaultObjectDefs.then(defs=>{if(alive&&defs&&!localObjectDefs)importedScene?.setObjectData(defs);});
  let resolvedObjectDefs:ReadonlyMap<string,import('./assets/objectData').ObjectDataRecord>|undefined;
  void defaultObjectDefs.then(defs=>{resolvedObjectDefs=defs;});
  void afterStartPackage.then(()=>{
    if(alive)scriptText.loadFonts(async()=>{const {loadNativeScriptFonts}=await import('./ui/NativeScriptFonts');return loadNativeScriptFonts(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href);});
  });
  void afterStartPackage.then(async()=>{const {createNativeScriptSprites}=await import('./ui/NativeScriptSprites');if(alive)scriptText.setSprites(createNativeScriptSprites(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href));}).catch(error=>{nativeScriptSpriteError=String(error);});
  /** CObject health per placed prop collider. A prop reinstalled after streaming starts over, as a recreated CObject does. */
  const propStates=new Map<number,NativeObjectState>();
  // The farm's grassplant atomics are map placements even when they have no collider.
  const burnableMapModels=new Set(['grassplant','grasshouse']),mapFireDamage=new Map<string,NativeObjectState>();
  const restoreMapFireDamage=(scene:NonNullable<typeof importedScene>)=>{
   for(const [key,state] of mapFireDamage){
    if(state.renderDamaged)scene.setModelPlacementDamaged(key,true);
    if(state.destroyed)scene.setModelPlacementTaken(key,true);
   }
  };
  weapons.onObjectFireDamage=(at,radius,amount)=>{
   const scene=importedScene;if(!scene)return;
   for(const prop of scene.modelPlacementsNear(burnableMapModels,at.x,at.y,radius)){
    const [x,y,z]=prop.position;
    if((x-at.x)**2+(y-at.y)**2+(z-at.z)**2>=radius*radius)continue;
    const name=prop.model.toLowerCase(),effect=(localObjectDefs??resolvedObjectDefs)?.get(name)?.values.collisionDamageEffect;
    if(!effect)continue;
    let state=mapFireDamage.get(prop.key);
    if(!state){state=newObjectState();mapFireDamage.set(prop.key,state);}
    if(state.health<=0)continue;
    // CObject::ObjectFireDamage (iOS 0x1002d9820) subtracts raw fire damage and changes the model at zero.
    state.health=Math.max(0,state.health-amount);
    if(state.health>0)continue;
    const result=objectDamage(state,0,effect,1);
    if(result.changedModel)scene.setModelPlacementDamaged(prop.key,true);
    if(result.removed)scene.setModelPlacementTaken(prop.key,true);
   }
  };
  /** Placements smashed or uprooted in the current streaming window, by model and position.
   * A window replacement rebuilds their colliders, so smashed ones are removed again and
   * uprooted ones return to their last pose; one that streamed out is forgotten, as SA
   * recreates the object when its area streams back in. */
  const smashedPlacements=new Set<string>();
  const movedPlacements=new Map<string,{translation:{x:number;y:number;z:number};rotation:{x:number;y:number;z:number;w:number};physics:Omit<import('./simulation/nativeScene').UprootPhysics,'linvel'|'angvel'>}>();
  /** IS_CAR_IN_AIR_PROPER's GetCollidingEntities test: the body touches a building (the fixed world that is not an
   * OBJECT.DAT dummy or object) or another vehicle. */
  const isVehicleBody=(handle:number)=>[...(fleet?.cars??[])].some(c=>c.car.body.handle===handle)||worldCar?.car.body.handle===handle||
    [...(fleet?.bikes??[]),...(fleet?.boats??[]),...(fleet?.planes??[])].some(v=>v.body.handle===handle);
  // IS_CAR_IN_AIR_PROPER also counts the wheels: AddCollisionRecord takes the entity a wheel line rests on (the road
  // is a building), so a car on its wheels is never in the air (the callers test the wheels first).
  const touchesBuildingOrVehicle=(body:import('@dimforge/rapier3d-compat').RigidBody)=>{
    let touching=false;
    for(let i=0;i<body.numColliders()&&!touching;i++){const collider=body.collider(i);sim.world.contactPairsWith(collider,other=>{
      if(touching||!other||other.isSensor()||other.handle===sim.playerCollider.handle)return;const owner=other.parent();if(!owner||owner.handle===body.handle)return;
      let contact=false;sim.world.contactPair(collider,other,m=>{if(m.numSolverContacts()||m.numContacts())contact=true;});if(!contact)return;
      const kind=importedScene?.sources.get(other.handle)?.entityKind;
      if(owner.isFixed()&&kind!=='dummy'&&kind!=='object')touching=true;
      else if(!owner.isFixed()&&isVehicleBody(owner.handle))touching=true;
    });}
    return touching;
  };
  const planeInAirProper=(plane:WorldPlane)=>!plane.grounded&&!touchesBuildingOrVehicle(plane.body);
  /** How close two collisions count as touching for CPhysical's collision records, kept for the frame's contacts: a
   * resting contact sits within this of the surface, and a ped's character controller stops a few centimetres short of
   * what it walks into where the game's ped would press against it. */
  const TOUCH_MARGIN=.1;
  /** The solid colliders of an entity a touching question names. */
  const touchColliders=(e:import('./simulation/ScmMission').ScmTouchEntity)=>{
    type Bodied={car?:{body?:import('@dimforge/rapier3d-compat').RigidBody};body?:import('@dimforge/rapier3d-compat').RigidBody};
    const body=e.kind==='player'?sim.playerBody:e.kind==='object'?scriptObjectViews?.bodyOf(e.handle):e.kind==='ped'?onFoot(e.entity)?.body:(e.entity as Bodied)?.car?.body??(e.entity as Bodied)?.body;
    const out:import('@dimforge/rapier3d-compat').Collider[]=[];
    if(body)for(let i=0;i<body.numColliders();i++){const c=body.collider(i);if(!c.isSensor()&&c.isEnabled())out.push(c);}
    return out;
  };
  /** Whether any collider of one touches any of the other: a contact the narrow phase already has, else the shapes
   * within TOUCH_MARGIN (a kinematic pair, a ped against a script object, makes no contact pair). */
  const collidersTouch=(a:readonly import('@dimforge/rapier3d-compat').Collider[],b:readonly import('@dimforge/rapier3d-compat').Collider[])=>{
    for(const ca of a)for(const cb of b){
      if(ca.handle===cb.handle)continue;
      let hit=false;sim.world.contactPair(ca,cb,m=>{if(m.numContacts()>0)hit=true;});if(hit)return true;
      try{if(ca.contactCollider(cb,TOUCH_MARGIN))return true;}catch{/* a shape pair Rapier has no contact query for (two meshes) */}
    }
    return false;
  };
  const placementKey=(model:string,[x,y,z]:readonly number[])=>`${model.toLowerCase()}:${x.toFixed(2)}:${y.toFixed(2)}:${z.toFixed(2)}`;
  /** Placements whose object has m_bRenderDamaged (or has gone), by lowercased model: their lights stay off. */
  const damagedLights=new Map<string,[number,number,number][]>();
  // Each broken lamp is recorded once: a damaged prop is hit again and again (every bullet, every frame a car leans on
  // it), and a list growing with each hit made every frame's lit-placement check slower over a long session.
  const markLightDamaged=(model:string,position:readonly number[])=>{const key=model.toLowerCase(),list=damagedLights.get(key)??[];if(list.some(p=>Math.abs(p[0]-position[0])<.05&&Math.abs(p[1]-position[1])<.05&&Math.abs(p[2]-position[2])<.05))return;list.push([position[0],position[1],position[2]]);damagedLights.set(key,list);};
  const lightIsDamaged=(model:string|undefined,m:readonly number[])=>!!model&&!!damagedLights.get(model)?.some(p=>Math.abs(p[0]-m[12])<.05&&Math.abs(p[1]-m[13])<.05&&Math.abs(p[2]-m[14])<.05);
  /** The map objects a script hid (SET_VISIBILITY_OF_CLOSEST_OBJECT_OF_TYPE) or took the collision off
   * (SET_USES_COLLISION_OF_CLOSEST_OBJECT_OF_TYPE), by placement key, applied again to every window that streams them in. */
  const hiddenPlacements=new Set<string>(),solidlessPlacements=new Set<string>(),scorchedPlacements=new Set<string>();
  const mapVisibilitySwaps=new NativeMapVisibility();
  function setScriptPlacementVisibility(key:string,visible:boolean){
    if(visible){hiddenPlacements.delete(key);solidlessPlacements.delete(key);}
    else{hiddenPlacements.add(key);solidlessPlacements.add(key);}
    mapVisibilitySwaps.setVisible(key,visible);
    importedScene?.setModelPlacementHidden(key,!visible);
    importedScene?.setModelPlacementCollision(key,visible);
  }
  function restoreSavedMapVisibility(){
    const saved=progression.savedMapVisibility;
    if(!checkpoint||!saved||saved.datasetIdentity!==importedScene?.datasetIdentity)return;
    const hidden=new Set(saved.hidden.map(([source,row])=>sourcePlacementKey(saved.datasetIdentity,source,'text',row)));
    // MAIN runs again before the browser resumes the checkpoint, so clear text placements hidden by its defaults.
    for(const key of hiddenPlacements){
      if(!hidden.has(key)&&permanentTextPlacement(key)?.datasetIdentity===saved.datasetIdentity)setScriptPlacementVisibility(key,true);
    }
    for(const key of hidden)setScriptPlacementVisibility(key,false);
  }
  let permanentObjectPlacements:PermanentObjectPlacements|null|undefined;
  function* scriptObjectPlacements(model:number|string,point:{x:number;y:number},radius:number):Iterable<ObjectSearchPlacement>{
    const scene=importedScene;
    if(!scene)return;
    if(permanentObjectPlacements===undefined&&scene.datasetIdentity?.startsWith('static-world:'))throw new ScmEntityPending('world placement index');
    const id=typeof model==='number'?model:scriptPickupModels?.byName.get(model.toLowerCase())?.id;
    if(id===undefined||!permanentObjectPlacements||permanentObjectPlacements.datasetIdentity!==scene.datasetIdentity){
      yield* scene.objectSearchPlacements(model);
      return;
    }
    const loaded=new Map([...scene.objectSearchPlacements(model)].map(placement=>[placement.key,placement] as const));
    for(const placement of permanentObjectPlacements.candidates(id,{x:point.x,y:point.y,radius})){
      const current=loaded.get(placement.key);
      if(current){
        loaded.delete(placement.key);
        yield placement.kind==='lod'&&current.kind!=='lod'?{...current,kind:'lod'}:current;
      }else if(!scene.hasModelPlacement(placement.key))yield placement;
    }
    yield* loaded.values();
  }
  const drawLastPlacements=new Map<string,boolean>();
  /** SORT_OUT_OBJECT_COLLISION_WITH_CAR: a script object's m_pEntityIgnoredCollision on a car, by object handle. */
  const sortedOutCollisions=new Map<number,{vehicle:{disposed?:boolean};body:import('@dimforge/rapier3d-compat').RigidBody;radius:number;pairs:string[];colliders:number[]}>();
  const pairKey=(a:number,b:number)=>a<b?`${a}:${b}`:`${b}:${a}`;
  const dropSortedOut=(handle:number)=>{
    const entry=sortedOutCollisions.get(handle);if(!entry)return;
    sortedOutCollisions.delete(handle);for(const pair of entry.pairs)sim.ignoredBodyPairs.delete(pair);
    for(const h of entry.colliders)sim.world.getCollider(h)?.setActiveHooks(RAPIER.ActiveHooks.NONE);
    if(mission?.runtime.game.objects.exists(handle))mission.runtime.game.objects.at(handle).ignoredAttachment=undefined;
  };
  /** CPhysical::ProcessCollisionSectorList lets go of the ignored entity once the two bounding spheres no longer
   * touch (or either is gone). */
  const releaseSortedOutCollisions=()=>{
    // DettachEntityFromEntity stores the old parent as m_pEntityIgnoredCollision. Asset completion can lag the command.
    for(const object of mission?.runtime.game.objects.all??[]){
     const parent=object.ignoredAttachment;if(!parent||sortedOutCollisions.has(object.handle))continue;
     const body=scriptObjectViews?.bodyOf(object.handle);if(!body?.isValid())continue;
     // Script vehicle 1 is the player's current vehicle; pool handles start at 1024.
     const entity=parent.kind==='vehicle'?(mission?.vehicles.entity(parent.handle)??(parent.handle===1?(worldCar?.occupied?worldCar:fleet?.occupied??playerPassenger?.car??fleet?.occupiedBike??fleet?.occupiedBoat??fleet?.occupiedPlane):undefined)):parent.kind==='ped'?mission?.pedByHandle(parent.handle):undefined;
     const exists=parent.kind==='object'?mission?.runtime.game.objects.exists(parent.handle):parent.kind==='ped'?parent.handle===1||mission?.peds.exists(parent.handle):parent.handle===1?!!entity:mission?.vehicles.exists(parent.handle);
     if(!exists){object.ignoredAttachment=undefined;continue;}
     const parentBody=parent.kind==='object'?scriptObjectViews?.bodyOf(parent.handle):parent.kind==='ped'?(entity==='player'?sim.playerBody:onFoot(entity)?.collider.parent()):entity?attachedBody(entity):undefined;
     if(!parentBody?.isValid())continue;
     const bounds=entity as {boundRadius?:number;assets?:{collision?:{bounds?:{radius?:number}}}};
     const radius=parent.kind==='object'?(scriptObjectViews?.boundsRadius(parent.handle)??0):parent.kind==='ped'?1.2:
      bounds.boundRadius??bounds.assets?.collision?.bounds?.radius??1;
     const colliders:number[]=[];for(let i=0;i<body.numColliders();i++){const c=body.collider(i);c.setActiveHooks(RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS);colliders.push(c.handle);}
     const parents=new Set<number>([parentBody.handle]);for(let i=0;i<parentBody.numColliders();i++){const p=parentBody.collider(i).parent();if(p)parents.add(p.handle);}
     const pairs=[...parents].map(p=>pairKey(body.handle,p));for(const pair of pairs)sim.ignoredBodyPairs.add(pair);
     sortedOutCollisions.set(object.handle,{vehicle:entity&&typeof entity==='object'?entity as {disposed?:boolean}:{},body:parentBody,radius,pairs,colliders});
    }
    for(const [handle,entry] of sortedOutCollisions){
     const body=scriptObjectViews?.bodyOf(handle);
     if(!body?.isValid()||entry.vehicle.disposed||!entry.body.isValid()){dropSortedOut(handle);continue;}
     const a=body.translation(),b=entry.body.translation();
     if(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>=(scriptObjectViews?.boundsRadius(handle)??0)+entry.radius)dropSortedOut(handle);
    }
  };
  const reapplySmashedProps=(scene:NonNullable<typeof importedScene>)=>{
    for(const key of hiddenPlacements)scene.setModelPlacementHidden(key,true);
    for(const key of solidlessPlacements)scene.setModelPlacementCollision(key,false);
    for(const key of scorchedPlacements)scene.setModelPlacementMaterialFlag(key,'scorched',true);
    for(const [key,state] of drawLastPlacements)scene.setModelPlacementMaterialFlag(key,'drawLast',state);
    if(!smashedPlacements.size&&!movedPlacements.size)return;
    const present=new Set<string>();
    for(const [handle,source] of [...scene.sources]){
      if(!source.placement)continue;
      const key=placementKey(source.modelName,source.placement.position);
      if(smashedPlacements.has(key)){present.add(key);scene.removePlacement(handle);continue;}
      const moved=movedPlacements.get(key);if(!moved)continue;
      present.add(key);
      const body=sim.world.getCollider(handle)?.parent();
      if(body&&!scene.placementInfo(handle)?.uprooted&&scene.uprootPlacement(handle,{...moved.physics,linvel:{x:0,y:0,z:0},angvel:{x:0,y:0,z:0}})){body.setTranslation(moved.translation,true);body.setRotation(moved.rotation,true);}
    }
    for(const key of smashedPlacements)if(!present.has(key))smashedPlacements.delete(key);
    for(const key of movedPlacements.keys())if(!present.has(key))movedPlacements.delete(key);
  };
  /** Keep uprooted visuals on their bodies and remember their poses for window replacements. */
  const syncMovedProps=()=>{
    const scene=importedScene;if(!scene)return;
    for(const pose of scene.syncMoving()){
      const source=scene.sources.get(pose.handle);if(!source?.placement)continue;
      const moved=movedPlacements.get(placementKey(source.modelName,source.placement.position));
      if(moved){moved.translation=pose.translation;moved.rotation=pose.rotation;}
      // CObject::Init's bIsLampPost (the street and traffic lights, and any model that sways in the wind, IDE flags
      // 0x800 and 0x1000): once it leans past GetUp().z < 0.66, cars pass through it.
      const q=pose.rotation,upY=1-2*(q.x*q.x+q.z*q.z);
      if(upY<.66&&!fallenLampPosts.has(pose.handle)&&isLampPost(source.modelName,scene.placementInfo(pose.handle)?.part.definition?.flags??0)){
        fallenLampPosts.add(pose.handle);
        const body=sim.world.getCollider(pose.handle)?.parent();if(body)for(let i=0;i<body.numColliders();i++)body.collider(i).setSolverGroups(FALLEN_LAMPPOST_SOLVER_GROUPS);
      }
      // CVehicle::SpecialEntityPreCollisionStuff: a car over a loose prop it cannot smash, under a unit on every axis of
      // its bounds, ignores the collision (the prop is under it); the pair is filtered for as long as that holds.
      const record=(localObjectDefs??resolvedObjectDefs)?.get(source.modelName.toLowerCase()),bounds=scene.placementInfo(pose.handle)?.part.collision?.bounds,propBody=sim.world.getCollider(pose.handle)?.parent();
      if(record&&bounds&&propBody&&fleet){
       const effect=record.values.collisionDamageEffect??0,size=[bounds.max[0]-bounds.min[0],bounds.max[1]-bounds.min[1],bounds.max[2]-bounds.min[2]] as const;
       for(const car of fleet.cars){
        if(car.disposed)continue;const b=car.car.body,cp=b.translation();
        const key=b.handle<propBody.handle?`${b.handle}:${propBody.handle}`:`${propBody.handle}:${b.handle}`;
        const near=Math.hypot(cp.x-pose.translation.x,cp.y-pose.translation.y,cp.z-pose.translation.z)<car.boundRadius+2;
        if(near&&carRollsOverProp({position:cp,rotation:b.rotation()},{position:pose.translation,rotation:pose.rotation,effect,boundsMax:bounds.max,boundsSize:size})){sim.ignoredBodyPairs.add(key);rolledOverPairs.add(key);}
        else if(rolledOverPairs.delete(key))sim.ignoredBodyPairs.delete(key);
       }
      }
    }
  };
  const fallenLampPosts=new Set<number>();
  /** The car and prop body pairs SpecialEntityPreCollisionStuff has filtered this frame. */
  const rolledOverPairs=new Set<string>();
  const LAMP_POST_MODELS=new Set(['mtraffic1','vgsstriptlights1','mtraffic2','lamppost1','lamppost2','lamppost3','doublestreetlght1','mlamppost']);
  const isLampPost=(model:string,flags:number)=>LAMP_POST_MODELS.has(model.toLowerCase())||(flags&0x1800)!==0;
  /** Collider handles are never reused (Rapier encodes a generation), so the states of colliders a window swap
   * retired would stay for the rest of the session: keep only those the installed window still owns. */
  const prunePropStates=(scene:NonNullable<typeof importedScene>)=>{
    for(const handle of propStates.keys())if(!scene.sources.has(handle))propStates.delete(handle);
    for(const handle of glassStates.keys())if(!scene.sources.has(handle))glassStates.delete(handle);
  };
  /** The last props removed by collisions, newest last, for the dev probe. */
  const smashedProps:{model:string;position:number[]}[]=[];
  /** OBJECT.DAT props a car can damage through CPhysical::ApplyCollision's static-object branch. */
  const scenePropFor:NonNullable<ScriptCar['propFor']>=other=>{
    const scene=importedScene,source=scene?.sources.get(other.handle),record=source&&(localObjectDefs??resolvedObjectDefs)?.get(source.modelName.toLowerCase());
    if(!scene||!record)return undefined;
    const values=record.values,effect=values.collisionDamageEffect??0,uprootLimit=values.uprootLimit??0,mass=values.mass??99999;
    // Hinges have disabled move force. A loose-prop push sets linear
    // velocity explicitly and would carry the door away from its jamb.
    if(values.specialCollisionResponse===6||values.specialCollisionResponse===7)return undefined;
    // Neither damageable nor movable: an ordinary wall to ApplyCollision.
    if(!effect&&(mass>=99998||uprootLimit>=9999))return undefined;
    let state=propStates.get(other.handle);
    if(!state||(state.destroyed&&other.parent()?.isEnabled()))propStates.set(other.handle,state=newObjectState());
    // CPhysical::ApplyAirResistance above 0.1 scales speed by airResistance per 1/50 s frame.
    const air=values.airResistance??.99,damping=air>.1&&air<1?-50*Math.log(air):0;
    const physics={mass,turnMass:values.turnMass??mass,elasticity:values.elasticity??0,damping};
    const colBounds=scene.placementInfo(other.handle)?.part.collision?.bounds,boundsSize=colBounds?[colBounds.max[0]-colBounds.min[0],colBounds.max[1]-colBounds.min[1],colBounds.max[2]-colBounds.min[2]] as const:undefined;
    /* CObject::TryToExplode and Explode (0x5A1340): the blast half a unit above the prop; a breakable prop then takes
     * ObjectDamage(10000) from a unit below it, and any other that takes collision force (mass under 99998) jumps 0.5
     * units a frame upward (25 m/s) and up to 0.0256 either way across, coming loose if it was fixed. From then on
     * CObject::ProcessControl hides it on a 1-in-32 roll each game frame (explodedProps). */
    const tryToExplode=()=>{
      if(!values.causesExplosion||state.exploded)return false;
      state.exploded=true;
      const [x,y,z]=source.placement?.position??[0,0,0],body=other.parent(),at=body?.isDynamic()?body.translation():{x,y:z,z:-y};
      weapons.objectExplosion(at);
      if(effect===COL_DAMAGE_EFFECT.breakable||effect===COL_DAMAGE_EFFECT.breakableRemoved)
        prop.damaged({result:objectDamage(state,10000,effect,values.collisionDamageMultiplier??1),damage:10000,point:{...at,y:at.y-1},normal:{x:0,y:1,z:0}});
      else if(mass<99998&&body){
        const kick={x:(Math.random()*2-1)*.0256*50,y:.5*50,z:-(Math.random()*2-1)*.0256*50};
        if(body.isDynamic()){const v=body.linvel();body.setLinvel({x:v.x+kick.x,y:v.y+kick.y,z:v.z+kick.z},true);}
        else prop.uproot(kick,{x:0,y:0,z:0},'explosion');
      }
      explodedProps.add(other.handle);
      // Explode's last step: an object whose FX plays on destruction plays it at its rotated offset (the reversed code
      // adds the position twice, as in ObjectDamage).
      if(record.effectName&&(values.fxType??0)===OBJECT_FX.playOnDestroyed){
       const q=source.placement?.rotation??[0,0,0,1],v=new Vector3(values.fxOffsetX??0,values.fxOffsetY??0,values.fxOffsetZ??0).applyQuaternion(new Quaternion(-q[0],-q[1],-q[2],q[3]).normalize());
       worldFx.objectFx(record.effectName,[x+v.x,y+v.y,z+v.z]);
      }
      return true;
    };
    const prop:NonNullable<ReturnType<NonNullable<ScriptCar['propFor']>>>={tryToExplode,effect,colDamageMultiplier:values.collisionDamageMultiplier??1,uprootLimit,mass,
      lampPost:isLampPost(source.modelName,scene.placementInfo(other.handle)?.part.definition?.flags??0),boundsSize,turnMass:physics.turnMass,elasticity:physics.elasticity,state,
    uproot:(linvel,angvel,cause='collision')=>{
      if(!source.placement||!scene.uprootPlacement(other.handle,{...physics,linvel,angvel}))return false;
      // CPhysical::ApplyCollision's static-object branch and CWorld::TriggerExplosionSectorList as a prop comes loose:
      // a fire hydrant bursts (Fx_c::TriggerWaterHydrant, unreversed: the water_hydrant system at its base, pointing
      // up), a parking meter knocked loose by a collision drops CreateSomeMoney(rand % 100), and any other prop that
      // does not cause explosions is marked exploded. Each happens once, on bIsExploded.
      {const model=source.modelName.toLowerCase(),[x,y,z]=source.placement.position;
       if(model==='fire_hydrant'&&!state.exploded){worldFx.objectFx('water_hydrant',[x,y,z],[0,0,1]);state.exploded=true;}
       else if(cause==='collision'&&(model==='parkingmeter'||model==='parkingmeterg')&&!state.exploded){moneyDrops.drop({x,y:z,z:-y},Math.floor(Math.random()*32768)%100);state.exploded=true;}
       else if(!values.causesExplosion)state.exploded=true;}
      const t=other.parent()!.translation(),r=other.parent()!.rotation();
      movedPlacements.set(placementKey(source.modelName,source.placement.position),{translation:{x:t.x,y:t.y,z:t.z},rotation:{x:r.x,y:r.y,z:r.z,w:r.w},physics});
      return true;
    },
    damaged:({result,damage,point,normal})=>{
      const [x,y,z]=source.placement?.position??[0,0,0];
      if(state.renderDamaged||result.removed)markLightDamaged(source.modelName,[x,y,z]);
      let exploded=false;
      if(result.removed){
        // CObject::ObjectDamage hands breakable objects to g_breakMan before turning their collision off.
        const breakable=effect===COL_DAMAGE_EFFECT.breakable||effect===COL_DAMAGE_EFFECT.breakableRemoved;
        const removed=scene.removePlacement(other.handle);if(!removed)return;
        smashedProps.push({model:source.modelName,position:[x,y,z]});if(smashedProps.length>64)smashedProps.shift();smashedPlacements.add(placementKey(source.modelName,[x,y,z]));movedPlacements.delete(placementKey(source.modelName,[x,y,z]));
        if(breakable&&source.placement)breakPlacement(source.placement,removed.part,damage*(values.collisionDamageMultiplier??1)>(values.smashMultiplier??0)*150,values);
        // CAudioEngine::ReportObjectDestruction reads the first sphere, box or triangle surface.
        const parts=removed.sources,first=parts.find(p=>p.kind==='sphere')??parts.find(p=>p.kind==='box')??parts.find(p=>p.kind==='mesh');
        sound.nativeEngine?.collisions.reportObjectDestruction({x,y,z},!first?undefined:first.kind==='mesh'?first.mesh.materials[0]:first.surface.material);
      }
      // CObject::TryToExplode: OBJECT.DAT's causes-explosion props (petrol pumps, barrels) blow up once.
      if(result.destroyed&&tryToExplode())exploded=true;
      if(!record.effectName||!objectDamagePlaysFx(values.fxType??0,damage,result.destroyed,exploded))return;
      // An X offset below -500 plays at the hit point along the normal (Fx_c::CreateMatFromVec); otherwise at the
      // object's rotated offset. The reversed code adds the position twice there, which would place it far away.
      const offset:[number,number,number]=[values.fxOffsetX??0,values.fxOffsetY??0,values.fxOffsetZ??0];
      if(offset[0]<-500)worldFx.objectFx(record.effectName,[point.x,-point.z,point.y],[normal.x,-normal.z,normal.y]);
      else{const q=source.placement?.rotation??[0,0,0,1],v=new Vector3(...offset).applyQuaternion(new Quaternion(-q[0],-q[1],-q[2],q[3]).normalize());worldFx.objectFx(record.effectName,[x+v.x,y+v.y,z+v.z]);}
    }};
    return prop;
  };
  /** Exploded causes-explosion props still in the world, which CObject::ProcessControl hides on a 1-in-32 roll. */
  const explodedProps=new Set<number>();
  const hideExplodedProps=()=>{for(const handle of explodedProps)if(Math.floor(Math.random()*32768)%32===10){explodedProps.delete(handle);importedScene?.removePlacement(handle);}};
  /** BreakManager_c: pieces of broken OBJECT.DAT props. */
  const breakManager=new NativeBreakManager(),breakPieces=new BreakPieces(render.scene);
  // CGlass: the world's glass windows crack and shatter into falling panes.
  const glass=new GlassPanes(),glassStates=new Map<number,GlassState>(),glassView=new GlassPanesView(render.scene);let glassTextured=false;
  const glassWindowAt=(handle:number)=>{
    const info=importedScene?.placementInfo(handle);if(!info||!isGlassDefinition(info.part.definition?.flags))return undefined;
    // CGlass::IsObjectGlass wants a CObject: a glass-flagged model without an OBJECT.DAT entry loads as a CBuilding.
    if(importedScene?.sources.get(handle)?.entityKind==='building')return undefined;
    let state=glassStates.get(handle);if(!state){state=newGlassState();glassStates.set(handle,state);}
    return {info,state};
  };
  /** CGlass::WindowRespondsToCollision for the placement behind `handle` (native move speed and point). */
  const breakWindow=(handle:number,damageIntensity:number,moveSpeed:[number,number,number],point:[number,number,number],max1Section:boolean)=>{
    const window=glassWindowAt(handle);if(!window||window.state.brokenAltogether)return false;
    const {info}=window,mesh=info.part.collision?.mesh,m=nativePlacementMatrix(info.placement).elements;
    const transform=(v:[number,number,number]):[number,number,number]=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]];
    const vertices:[number,number,number][]=[];if(mesh)for(let i=0;i<Math.min(4,mesh.positions.length/3);i++)vertices.push([mesh.positions[i*3],mesh.positions[i*3+1],mesh.positions[i*3+2]]);
    const frame=mesh&&mesh.indices.length===6?windowFrame(vertices,transform):undefined;
    const base=frame?frame.vert0:transform([0,0,0]);
    const hit=sim.world.castRay(new RAPIER.Ray({x:base[0],y:base[2]+.5,z:-base[1]},{x:0,y:-1,z:0}),60,true,RAPIER.QueryFilterFlags.ONLY_FIXED,undefined,undefined,undefined,c=>c.handle!==handle);
    const groundZ=hit?base[2]+.5-hit.timeOfImpact:base[2]-2;
    if(!windowRespondsToCollision(window.state,glass,frame,damageIntensity,moveSpeed,point,max1Section,gameTimeMs,groundZ))return false;
    importedScene?.removePlacement(handle);
    sound.nativeEngine?.collisions?.reportGlassCollisionEvent('breakFast',{x:base[0],y:base[1],z:base[2]});
    return true;
  };
  let explodedClock=0,breakClock=0,glassClock=0,glassShown=false;
  /** CBirds, stepped on CTimer's 30 fps frames like the break pieces. */
  const birds=new NativeBirds();let birdClock=0,birdFrame=0,streakClock=0;
  let lastBulletLine:[{x:number;y:number;z:number},{x:number;y:number;z:number}]|undefined;
  weapons.onBulletLine=(a,b)=>{lastBulletLine=[{...a},{...b}];birds.handleGunShot([a.x,-a.z,a.y],[b.x,-b.z,b.y]);};
  /** CBulletTraces, and the whizz of a bullet passing near the camera (PlayFrontEndSoundForTrace). */
  // TheCamera.GetMatrix().GetRight() is CrossProduct(up, front), which points to the screen's left.
  const bulletTraces=new NativeBulletTraces(()=>{const m=render.camera.matrixWorld.elements;return {position:{x:m[12],y:m[13],z:m[14]},right:{x:-m[0],y:-m[1],z:-m[2]},up:{x:m[4],y:m[5],z:m[6]},forward:{x:-m[8],y:-m[9],z:-m[10]}};},
    (event,volume)=>sound.frontend(event,volume)),bulletTracesMesh=new NativeImmediateTriangles(render.scene,16*12,'Native bullet traces',6.3,false),headlightBeams=new HeadlightBeams(render.scene),searchlightBeamsMesh=new SearchlightBeams(render.scene),searchlightPools=new NativeLightPools(render.scene),carLightPoolsTwin=new NativeLightPools(render.scene),pedShadows=new NativeLightPools(render.scene,{blend:'alpha',name:'Native ped shadows',renderOrder:5.1}),scorchShadows=new NativeLightPools(render.scene,{blend:'alpha',name:'Native scorch marks',renderOrder:5.05}),scorches=new NativePermanentShadows(),extraCarShadows=new NativeLightPools(render.scene,{blend:'alpha',name:'Native extra player shadows',renderOrder:5.1}),carLightPoolsSingle=new NativeLightPools(render.scene);
  bulletTraces.clock=()=>gameTimeMs;
  /** CMotionBlurStreaks behind thrown grenades and molotovs; fogged with the sky's bottom colour. */
  const streaks=new NativeMotionBlurStreaks(),streaksMesh=new NativeImmediateTriangles(render.scene,4*12,'Native motion blur streaks',6.25,true);
  const waterCannonMesh=new NativeImmediateTriangles(render.scene,31*18,'Native water cannon',6.28,true);
  const npcCannonMesh=new NativeImmediateTriangles(render.scene,2*31*18,'Native fire engine water cannons',6.28,true);
  // CShinyTexts: the pedestrian walk / don't-walk signs on traffic light poles.
  // MAX_SHINYTEXTS: 32 a frame; further registrations are dropped.
  const shinyTexts=new NativeShinyTexts(render.scene,32);
  /** CSetPieces from the INITIAL mission; each request is generated here and reported back. */
  let setPieces:NativeSetPieces|undefined,setPieceClock=0,setPieceFrame=0,setPieceAttempts=0,setPieceError='';
  const generateSetPiece=async(request:SetPieceRequest)=>{
    let success=false,copSetup=false;setPieceAttempts++;
    try{
      if(request.kind==='cars'){
        const cars:ScriptCar[]=[];
        for(const piece of request.cars){const car=await police?.spawnSetPieceCar(piece);if(car)cars.push(car);else if(request.together)break;}
        if(request.together&&cars.length<request.cars.length)for(const car of cars)police?.removeSetPieceCar(car);
        else success=cars.length>0;
      }else{
        // CSetPiece::TryToGenerateCopPed: a CCopPed of the level on the ground at the spawn point, facing its target, under
        // CTaskComplexBeCop with a CTaskComplexGoToPointAndStandStill (run) to the target. CTaskComplexWanderCop runs
        // that go-to only while ShouldPursuePlayer is false (a clean wanted level); otherwise the pursuit starts at once.
        const p=sim.player.position,level=Math.max(0,Math.min(3,nativeLevelAt([p.x,-p.z,p.y])));
        const crowd=pedestrians;if(!crowd)return;
        const spawned:Pedestrian[]=[];
        try{
          for(const cop of request.cops){
            const x=cop.spawn[0],z=-cop.spawn[1],ground=sim.world.castRay(new RAPIER.Ray({x,y:p.y+60,z},{x:0,y:-1,z:0}),160,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
            if(!ground){if(request.together)break;continue;}
            const id=await crowd.spawnOfficer(DEFAULT_COP_MODEL[level],22,{x,y:p.y+60-ground.timeOfImpact,z},Math.atan2(cop.target[0]-cop.spawn[0],-(cop.target[1]-cop.spawn[1])),undefined,60,true,undefined,undefined,ped=>{
              spawned.push(ped);copSetup=true;
            });
            if(id===false){if(request.together)break;continue;}
            if(law.level===0)crowd.sendOfficer(id,{x:cop.target[0],z:-cop.target[1]},false,.5);
          }
          success=request.together?spawned.length===request.cops.length:spawned.length>0;
        }finally{
          if(!success&&request.together)for(const cop of spawned)crowd.removeCollider(cop.collider.handle);
        }
      }
    }catch(error){setPieceError=String(error);}finally{
      // SetupCop starts the cooldown even if the second cop fails and the first is deleted.
      setPieces?.generated(request.piece,success||copSetup,gameTimeMs);
    }
  };
  /** The entities scripts' mission audio reports were made at, by kind and handle (NativeScriptAudio's physicals). */
  const missionAudioEntities=new Map<string,import('./audio/native/NativeSound').NativePhysicalEntity>();
  /** CTagManager, from the world's IPLs once the world worker is ready. */
  let tagManager:NativeTagManager|undefined,tagScene:unknown;
  weapons.onSprayPaint=(point,radius)=>{
   if(!tagManager||!importedScene)return undefined;
   const [x,y,z]=point;
   const placements=importedScene.objectSearchPlacements(undefined,{point:{x,y,z},radius});
   const state=tagManager.sprayPaint(point,radius,placements,(key,alpha,message)=>{
    importedScene?.setTagAlpha(key,alpha);progression.tags=tagManager!.saved();
    // CGarages::TriggerMessage("TAG_ONE"/"TAG_ALL") for 5 s, not in widescreen, with the counts put in its ~1~s.
    if(message&&!mission?.runtime.game.widescreenOn){if(message.message==='TAG_ALL')triggerGarageMessage('TAG_ALL',-1,-1);else triggerGarageMessage('TAG_ONE',message.tagged,message.total);}
  });return {state,direction:tagManager.sprayDirection};};
  weapons.onSprayPainted=()=>sound.frontend(AE_FRONTEND.partMissionComplete);
  weapons.onTrace=(from,to,source)=>{
    // FireOneInstantHitRound's aircraft-gun streak.
    if(source==='aircraft'){bulletTraces.addTrace(from,to,.02,750,150);return;}
    // The first-person camera modes leave no trace of the player's shots while he moves under 0.05 units a frame.
    const still=source==='player'&&!!render.firstPerson&&Math.hypot(sim.player.speed,sim.player.verticalSpeed)<.05*50;
    bulletTraces.addWeaponTrace(from,to,Math.random,still);
  };
  /** BreakObject_c::Init for a removed placement: its first atomic's breakable plugin, placement matrix and collision bounds. */
  const breakPlacement=(placement:import('./assets/ipl').IplInstance,part:import('./assets/scene').ScenePart,justFaces:boolean,values:import('./assets/objectData').ObjectDataRecord['values'])=>{
    const bounds=part.collision?.bounds;if(!bounds)return;
    breakModel(part.model,part.textures,bounds,nativePlacementMatrix(placement).elements,justFaces,values);
  };
  /** BreakObject_c::Init for a model at a native matrix: its first atomic's breakable plugin and its collision bounds. */
  const breakModel=(model:import('./assets/dff').DffModel,modelTextures:readonly import('./assets/modelTextures').ModelTexture[],bounds:{min:readonly [number,number,number];max:readonly [number,number,number]},m:ArrayLike<number>,justFaces:boolean,values:import('./assets/objectData').ObjectDataRecord['values'])=>{
    const atomic=model.atomics[0],info=atomic&&model.geometries[atomic.geometry]?.breakable;if(!info)return;
    const ambient=render.lighting.nativeWorldAmbient;
    const object=breakManager.add({
      info,ltm:rwMatrix([m[0],m[1],m[2]],[m[4],m[5],m[6]],[m[8],m[9],m[10]],[m[12],m[13],m[14]]),
      velocity:[values.breakVelocityX??0,values.breakVelocityY??0,values.breakVelocityZ??0],velocityRandom:values.breakVelocityRandom??0,
      justFaces,sparks:!!values.sparksOnImpact,bounds:{min:[...bounds.min],max:[...bounds.max]},
      // AmbientLightColourForFrame (timecycle ambient x CCoronas::LightsMult) x 255; the static default is 32.
      ambient:ambient?[ambient[0]*255,ambient[1]*255,ambient[2]*255]:[32,32,32],
      ground:([x,y,z])=>{
        const hit=sim.world.castRayAndGetNormal(new RAPIER.Ray({x,y:z,z:-y},{x:0,y:-1,z:0}),z+1000,true,RAPIER.QueryFilterFlags.ONLY_FIXED,undefined,undefined,undefined,collider=>importedScene?.sources.get(collider.handle)?.entityKind!=='dummy');
        return hit?{z:z-hit.timeOfImpact,normal:[hit.normal.x,-hit.normal.z,hit.normal.y]}:undefined;
      },
      random:Math.random,
    });
    if(!object)return;
    const wanted=new Set(info.textures.map(name=>name.toLowerCase())),textures=new Map<string,import('three').Texture>();
    for(const texture of modelTextures)if(wanted.has(texture.name.toLowerCase())&&!textures.has(texture.name.toLowerCase()))textures.set(texture.name.toLowerCase(),nativeTexture(texture));
    breakPieces.attach(object,textures);
  };
  /** A model's OBJECT.DAT values, by id (through the IDE's dff name) or by name. */
  const objectDefValues=(model:number|string)=>{
    const name=typeof model==='number'?scriptPickupModels?.byId.get(model)?.model:model;
    return name?(localObjectDefs??resolvedObjectDefs)?.get(name.toLowerCase())?.values:undefined;
  };
  const isForkObjectCollider=(handle:number)=>scriptObjectViews?.objectForCollider(handle)!==undefined||
    importedScene?.sources.get(handle)?.entityKind==='object';
  const forkObjectFor:NonNullable<ScriptCar['forkObjectFor']>=collider=>{
    const handle=scriptObjectViews?.objectForCollider(collider.handle),objects=mission?.runtime.game.objects;
    if(handle===undefined||!objects?.exists(handle))return;
    const object=objects.at(handle),values=objectDefValues(object.model);
    if(!values||!object.usesCollision||object.broken||object.dontApplySpeed||object.mass>=99998||
      object.attachedTo||object.attachedToEntity||object.carriedByRope||object.heldBy||object.door||object.poolBall)return;
    const mass=object.mass,turnMass=object.turnMass??values.turnMass??mass;
    return {mass,turnMass,elasticity:values.elasticity??0,uprootLimit:values.uprootLimit??0,
      uproot:(move,turn)=>{
        if(!object.isStatic)return false;
        objects.setDynamic(handle,true);
        objects.setVelocity(handle,{x:move.x,y:-move.z,z:move.y});
        objects.setTurnSpeed(handle,{x:turn.x,y:-turn.z,z:turn.y});
        return true;
      }};
  };
  /** CWeapon::DoBulletImpact (and CBulletInfo::Update for the sniper) on a script object:
   * ObjectDamage with the gun-break damage for a breakable, and the sniper's 50 on anything. The push a lighter
   * object takes is not applied: the record holds the object where the script put it. */
  const shootScriptObject=(handle:number,sniper:boolean,weapon:number,byPlayer=true)=>{
    const objects=mission?.runtime.game.objects;if(!objects?.exists(handle))return;
    const object=objects.at(handle),values=objectDefValues(object.model);
    const info={effect:object.colDamageEffect,colDamageMultiplier:object.colDamageMultiplier,uprootLimit:values?.uprootLimit??0,mass:object.mass,gunBreakMode:values?.gunBreakMode,smashMultiplier:object.smashMultiplier};
    const damages=sniper?sniperHitsObject(info,object.isStatic).damages:[bulletHitsObject(info,object.isStatic,false).damage].filter((d):d is number=>d!==undefined);
    for(const damage of damages)objects.damage(handle,damage,weapon,byPlayer?'player':'other');
  };
  /** CWeapon::DoBulletImpact on an OBJECT.DAT prop: a push that can unfreeze it, or ObjectDamage for breakables. */
  const shootProp=(hit:import('@dimforge/rapier3d-compat').RayColliderIntersection,point:{x:number;y:number;z:number},incremental:boolean,sniper:boolean,weapon:number,byPlayer=true)=>{
    const scriptObject=scriptObjectViews?.objectForCollider(hit.collider.handle);
    if(scriptObject!==undefined){shootScriptObject(scriptObject,sniper,weapon,byPlayer);return;}
    // CGlass::WasGlassHitByBullet: the first round cracks a window, later ones break it one time in four.
    const window=glassWindowAt(hit.collider.handle);
    if(window){const outcome=wasGlassHitByBullet(window.state);if(outcome==='break')breakWindow(hit.collider.handle,0,[0,0,0],[point.x,-point.z,point.y],false);return;}
    const collider=hit.collider,prop=scenePropFor(collider),body=collider.parent();if(!prop||!body||prop.state.destroyed)return;
    const record=importedScene?.sources.get(collider.handle),values=record&&(localObjectDefs??resolvedObjectDefs)?.get(record.modelName.toLowerCase())?.values;
    const normal={x:hit.normal.x,y:hit.normal.y,z:hit.normal.z};
    if(sniper){
     const out=sniperHitsObject({...prop,gunBreakMode:values?.gunBreakMode,smashMultiplier:values?.smashMultiplier},!body.isDynamic());
     if(out.unfreeze&&!prop.uproot({x:0,y:0,z:0},{x:0,y:0,z:0}))return;
     // ApplyMoveForce: speed only, no turn.
     if(out.moveForce!==undefined&&body.isDynamic())body.applyImpulse({x:normal.x*out.moveForce*50,y:normal.y*out.moveForce*50,z:normal.z*out.moveForce*50},true);
     for(const damage of out.damages){if(prop.state.destroyed)break;prop.damaged({result:objectDamage(prop.state,damage,prop.effect,prop.colDamageMultiplier),damage,point,normal});}
     return;
    }
    const out=bulletHitsObject({...prop,gunBreakMode:values?.gunBreakMode,smashMultiplier:values?.smashMultiplier},!body.isDynamic(),incremental);
    if(out.damage!==undefined){prop.damaged({result:objectDamage(prop.state,out.damage,prop.effect,prop.colDamageMultiplier),damage:out.damage,point,normal});return;}
    if(out.unfreeze&&!prop.uproot({x:0,y:0,z:0},{x:0,y:0,z:0}))return;
    // ApplyForce(normal x force) in mass x units per frame: 50 times that in kg m/s.
    if(out.force!==undefined&&body.isDynamic())body.applyImpulseAtPoint({x:normal.x*out.force*50,y:normal.y*out.force*50,z:normal.z*out.force*50},point,true);
  };
  weapons.onObjectShot=shootProp;
  weapons.onPlayerBulletImpact=handle=>{
    const source=importedScene?.sources.get(handle);
    if(source?.entityKind==='building'&&source.placement&&scriptObjectViews?.objectForCollider(handle)===undefined&&mission)
      mission.runtime.game.playerInfo.lastBuildingModelsShot[0]=source.placement.modelId;
  };
  carEntry.playerCantBeDraggedOut=()=>mission?.playerCantBeDraggedOut??false;
  /** After CTaskComplexCarSlowBeDraggedOut the player lies where the jacked clip ends, then
   * CTaskComplexFallAndGetUp: a second down and the get-up, the fall a cop can arrest in. */
  carEntry.onPlayerDraggedOut=clip=>{
    const view=render.nativeCharacter,getUp=playerFall(view,clip.key);
    view?.holdClipEnd(`dragged:${clip.key}`,clip.clip,1);
    sim.knockdown=1+getUp;sim.knockdownLie=1;sim.knockdownGetUp=playerGetUp=getUp;
  };
  /** CEventDamage on the player: ComputeDamageAnim flinches, knockdowns through CTaskComplexFallAndGetUp
   * (fall, a second on the ground, get up), and ComputeDeathAnim when the hit kills. */
  let playerHitAnimDelay=0,playerDamageAnimId=-1,playerGetUp=0,playerFallClip:string|undefined,playerStuckUnderCar=false;let playerDive:{elapsed:number;duration:number}|undefined;const playerDamageRandom=new WindowsCrtRandom(1);
  let playerFallVersion=0;
  /** Records the clip the player fell with and returns the length of the get-up it calls for (CTaskSimpleGetUp). */
  const playerFall=(view:import('./render/NativeCharacter').NativeCharacter|undefined,clip:string)=>{playerFallVersion++;playerFallClip=clip;if(clip!=='ev_dive')playerDive=undefined;return view?.reactionDuration(getUpClip(clip))??1.2;};
  const startPlayerKnockdown=(view:import('./render/NativeCharacter').NativeCharacter,clip:string,lie:number)=>{
   const fall=view.reactionDuration(clip)??1,getUp=playerFall(view,clip);
   sim.knockdown=fall+lie+getUp;sim.knockdownLie=lie;sim.knockdownGetUp=playerGetUp=getUp;
   view.playReaction(clip,fall+lie);
  };
  // A teleport flushes the knockdown's fall and get-up: CJ stands at the destination rather than lying there.
  sim.playerInAirTask=()=>!sim.jetPack&&!!render.nativeCharacter?.jumping;
  const parachuteOwnsPose=()=>{
    const clip=render.nativeCharacter?.reactionName;
    return clip==='fall_skydive'||clip==='para_open'||clip==='para_float';
  };
  // The parachute script owns these airborne poses and its landing. Keep the ordinary fall state clear.
  sim.playerFallHeld=()=>playerTasks.uninterruptable||parachuteOwnsPose();
  const abortPlayerAttack=()=>{
    weapons.interruptMelee();
    weapons.interruptThrow();
    weapons.interruptStealth();
    render.nativeCharacter?.clearMeleeReaction();
  };
  sim.onFlushPlayerTasks=gettingUp=>{
    abortPlayerAttack();
    if(gettingUp){playerFallVersion++;playerDive=undefined;playerGetUp=0;playerStuckUnderCar=false;playerFallClip=undefined;render.nativeCharacter?.clearReaction();}
  };
  /** CPedPlacement::IsPositionClearOfCars at the player's origin (a unit above the feet). */
  const carOverPlayer=()=>{
    const q=sim.player.position,origin={x:q.x,y:q.y+1,z:q.z},probe=new RAPIER.Ball(GET_UP_CLEAR_RADIUS),still={x:0,y:0,z:0,w:1};
    for(const car of fleet?.cars??[]){
      if(!car.car.body.isEnabled()||car.occupied)continue;
      const c=car.car.body.translation(),reach=(car.boundRadius??Infinity)+GET_UP_CLEAR_RADIUS;
      if((c.x-origin.x)**2+(c.z-origin.z)**2>reach*reach)continue;
      for(let i=0;i<car.car.body.numColliders();i++){const collider=car.car.body.collider(i);if(!collider.isSensor()&&collider.intersectsShape(probe,origin,still))return car;}
    }
    return undefined;
  };
  const playerDamageReactions=(dt:number)=>{
    const view=render.nativeCharacter;
    if(view)view.reactionPaused=sim.knockdownStalled;
    if(sim.player.health>0&&playerDied){playerDied=false;view?.clearReaction();}
    // CTaskSimpleInAir's FALL_FALL while CJ drops, then CTaskComplexInAirAndLand's landing of it: FALL_COLLAPSE, or
    // after the fastest falls CTaskSimpleFall's KO_SKID_BACK for 700 ms and the get-up.
    if(view&&sim.player.health>0){
      if(sim.fall.falling&&!sim.player.grounded&&!sim.player.swimming&&view.hasReaction('fall_fall')&&!view.reactionName)view.playReaction('fall_fall',Infinity);
      else if(view.reactionName==='fall_fall'&&(sim.player.grounded||sim.player.swimming)&&!sim.fallLanding)view.clearReaction();
      const landing=sim.fallLanding;sim.fallLanding=undefined;
      const parachuting=parachuteOwnsPose();
      if(landing||parachuting){
        if(carEntry.rolling)carEntry.cancel();
        if(bikeMount.rolling)bikeMount.abandon();
      }
      if(parachuting&&playerFallClip?.startsWith('car_rollout_')){
        playerFallClip=undefined;playerGetUp=0;sim.knockdown=0;sim.knockdownLie=0;sim.knockdownGetUp=0;
      }
      // CTaskSimpleFall counts its 700 ms down only once the clip has finished.
      if(landing==='knockdown'&&view.hasReaction('ko_skid_back')){const fall=view.reactionDuration('ko_skid_back')??1,getUp=playerFall(view,'ko_skid_back');sim.knockdown=fall+.7+getUp;sim.knockdownLie=.7;sim.knockdownGetUp=playerGetUp=getUp;view.playReaction('ko_skid_back',fall+.7);}
      else if(landing==='collapse'&&view.hasReaction('fall_collapse')){
        const duration=view.reactionDuration('fall_collapse')??1;
        playerFallVersion++;view.playReaction('fall_collapse',duration);
        playerGetUp=0;sim.knockdown=duration;sim.knockdownLie=0;sim.knockdownGetUp=0;
      }
    }
    // A CJ killed while he lies stays down: the death sequence owns him, not the get-up.
    const recoveryReady=playerGetUp>0&&sim.knockdown<=playerGetUp&&sim.player.health>0;
    const supported=sim.player.grounded||sim.player.swimming;
    if(recoveryReady&&!supported)sim.knockdown=playerGetUp;
    if(recoveryReady&&supported&&view){
      // EvasiveDiveAndGetUp rotates a quarter turn after its pause, before GetUp tests for cars.
      if(playerDive){const h=sim.player.heading-Math.PI/2;sim.player.heading=Math.atan2(Math.sin(h),Math.cos(h));playerDive=undefined;}
      // CTaskSimpleGetUp::StartAnim: a car over the origin sphere keeps CJ down (bStuckUnderCar) and runs him over for
      // the time step a frame; otherwise the get-up matching the fall clip's ANIMATION_IS_FRONT flag plays.
      if(getUpBlockedBy(carOverPlayer()?{bike:false,standingOn:false,attached:false}:undefined)){
        // CTaskSimpleGetUp does not start while bStuckUnderCar: the fall clip stays on its last frame. Its reaction has
        // usually just ended as the lie ran out, so it is put back held on that frame.
        playerStuckUnderCar=true;sim.knockdown=playerGetUp;sim.knockdownLie=0;
        if(playerFallClip&&view.reactionName!==playerFallClip&&view.hasReaction(playerFallClip))view.playReaction(playerFallClip,Infinity,false,view.reactionDuration(playerFallClip)??0);else view.holdReaction();if(dt>0)sim.damagePlayer(stuckUnderCarDamage(dt*50,true),false,{weapon:WEAPON.runOverByCar});
      }else{playerStuckUnderCar=false;view.playReaction(getUpClip(playerFallClip),playerGetUp,true);playerGetUp=0;}
    }
    applyPlayerDamageEvents();
    // Deaths without a damage event (fire, drowning, a wrecked car) still leave CJ down.
    if(view&&sim.player.health<=0&&!playerDied){playerDied=true;if(view.hasReaction('ko_shot_front'))view.playReaction('ko_shot_front',Infinity);}
  };
  const applyPlayerDamageEvents=()=>{
    if(!sim.damageEvents.length)return;
    const view=render.nativeCharacter;
    for(const event of sim.damageEvents.splice(0)){
      if(!view)continue;
      // Weapons take GetLocalDirection toward the attacker (Weapon.cpp DoBulletImpact); a blast takes it from the blast
      // toward the victim (CWorld::TriggerExplosionSectorList's impactVelocity).
      const p=sim.player.position,away=event.weapon===WEAPON.explosion?-1:1,direction=event.from?browserLocalDirection(sim.player.heading,(event.from.x-p.x)*away,(event.from.z-p.z)*away):0;
      const moveState=sim.player.speed<.1?PEDMOVE.still:sim.player.speed<3?PEDMOVE.walk:sim.player.speed<7?PEDMOVE.run:PEDMOVE.sprint;
      const victim={player:true,inVehicle:false,moveState,fallingOrGettingUp:sim.knockdown>0,standing:sim.player.grounded,submerged:sim.player.swimming,hitAnimDelayUntil:playerHitAnimDelay,driving:false};
      const fight=damageSourceFight(event.fight),comboHit=direction===0?event.fight?.hits?.[event.fight.move]:undefined;
      const bindComboHit=()=>{
        if(!comboHit)return;
        const name=comboHit.name.toLowerCase();
        if(!view.hasReaction(name))view.installReactions({[name]:comboHit});
      };
      if(event.died){
        playerDied=true;playerGetUp=0;playerStuckUnderCar=false;
        // ComputeDeathAnim's floor branch has no player test: CJ killed while he falls or lies (head below his root)
        // takes FLOOR_HIT, or FLOOR_HIT_F on his front.
        const lying=sim.knockdown>sim.knockdownGetUp;
        const death=computeDeathAnim({weapon:event.weapon,pedPiece:event.piece??PED_PIECE.torso,direction,health:0,damageArmour:event.armour,damageHealth:event.health,victim:{...victim,headBelowRoot:lying,lyingOnFront:lying&&isFrontClip(playerFallClip)},source:{ped:true,fight},megaPunch:megaPunchBlow(event.weapon),nextRandom:()=>playerDamageRandom.next()});
        if(death.id===ANIM_ID.fightHit1)bindComboHit();
        const clip=death.clip&&view.hasReaction(death.clip)?death.clip:'ko_shot_front';view.playReaction(clip,Infinity);
        knockPlayer(death.force,event.from);
        continue;
      }
      // CTaskSimpleFall refuses damage that leaves CJ alive, through the fall and the time lying (and the get-up waits
      // while he is stuck under a car). CTaskSimpleGetUp::MakeAbortable gives way once its clip plays: the get-up ends and
      // the hit gets its own response, so a blow as he rises flinches or floors him again.
      if(sim.knockdown>0&&(playerGetUp>0||playerStuckUnderCar))continue;
      // The get-up gives way only to a response that replaces it (HandleEvents aborts the task for one).
      const endGetUp=()=>{if(sim.knockdown>0){sim.knockdown=0;sim.knockdownGetUp=0;view.clearReaction();}};
      // WEAPON_DROWNING short of death animates nothing: the swim task or the seat refuses the event.
      if(event.weapon===WEAPON.drowning)continue;
      // CTaskComplexEnterCar (and the leave and the seat) aborts only at ABORT_PRIORITY_IMMEDIATE once past the walk to the
      // door: a damage response cannot floor or flinch CJ pinned to a door or seated (the hurt still counts).
      if(carEntry.pinned||carEntry.seated||bikeMount.pinned)continue;
      // CEventDamage::ComputeDamageAnim for a ped in any vehicle (bInVehicle) sets no animation: riding a bike, a boat, a
      // plane or a passenger seat, a hit neither flinches nor floors CJ on foot (the bike's knock-off response,
      // ComputeKnockOffBikeResponse, is unreversed).
      if(fleet?.occupiedBike||fleet?.occupiedBoat||fleet?.occupiedPlane||playerPassenger||worldCar?.occupied||fleet?.occupied)continue;
      // CTaskSimpleClimb::MakeAbortable refuses any event under priority 71 while the ped lives: damage (65) cannot
      // floor or flinch a climbing CJ.
      if(sim.climb)continue;
      // CTaskSimpleSwim::MakeAbortable likewise gives way only to priority 71 or a killing blow, so ComputeDamageAnim
      // drops the fall (m_bFallDown false) and plays nothing: a swimming CJ is neither floored nor flinched.
      if(sim.player.swimming)continue;
      // CTaskSimpleJump, CTaskSimpleInAir and CTaskSimpleLand refuse an urgent abort too: ComputeDamageAnim sets
      // ANIM_ID_DOOR_LHINGE_O without the fall, so a hit on the launch, in the air or on the landing neither floors nor
      // flinches CJ (the jetpack is no jump). The tasks as they stood when the event was raised count: a blast's own lift
      // has not started the in-air task yet.
      if(event.inAirTask)continue;
      // CTaskSimpleJetPack::MakeAbortable refuses a damage event while the flier lives: no fall, no flinch on the pack.
      if(sim.jetPack&&sim.player.health>0)continue;
      if(event.fall){
        // TriggerExplosionSectorList lifts a standing ped (bIsStanding false, 4 up): it falls with the
        // blast's knockout clip for the direction and gets up.
        // A car strike (KillPedWithCar's lesser branch) falls the same way with the ramming clips.
        const blast=computeDeathAnim({weapon:event.weapon,pedPiece:PED_PIECE.torso,direction,health:0,damageArmour:0,damageHealth:event.health,victim,source:{ped:false}});
        const clip=blast.clip&&view.hasReaction(blast.clip)?blast.clip:'ko_skid_front';
        // CTaskComplexFallAndGetUp's lie: 500 ms for the player after a car or a fall (1000 for a street ped), else
        // 1000 / (shooting rate / 40).
        const lie=event.weapon===WEAPON.rammedByCar||event.weapon===WEAPON.runOverByCar||event.weapon===WEAPON.fall?.5:1;
        endGetUp();startPlayerKnockdown(view,clip,lie);
        continue;
      }
      // CEventHandler::ComputeDamageResponse: past CWeaponInfo::TypeIsWeapon (type < WEAPON_LAST_WEAPON, 47) only a car's
      // ram or run-over and a fall get a response (the fall task above); a blast that leaves CJ standing plays no flinch
      // and starts no hit-animation wait, so a gunshot just after it still flinches him.
      if(event.weapon>=47)continue;
      const hit=computeDamageEventAnim({weapon:event.weapon,pedPiece:event.piece??PED_PIECE.torso,direction,health:sim.player.health,damageArmour:event.armour,damageHealth:event.health,victim,source:{ped:true,fight},previousAnimId:playerDamageAnimId,nextRandom:()=>playerDamageRandom.next(),nowMs:Math.floor(elapsed*1000)});
      if(hit.id===ANIM_ID.fightHit1)bindComboHit();
      if(hit.hitAnimDelayUntil!==undefined)playerHitAnimDelay=hit.hitAnimDelayUntil;
      playerDamageAnimId=hit.id;
      if(!hit.clip||!view.hasReaction(hit.clip))continue;
      endGetUp();
      if(hit.fallDown){
        // Fall, lie a second, then get up; input waits for all of it.
        const fall=view.reactionDuration(hit.clip)??1,getUp=playerFall(view,hit.clip);
        sim.knockdown=fall+1+getUp;sim.knockdownLie=1;sim.knockdownGetUp=playerGetUp=getUp;view.playReaction(hit.clip,fall+1);
      }else if(!isPartialShotHit(hit.id)){
        // CTaskSimpleBeHit holds the physical response slot. A partial gunshot flinch
        // adds an animation association and leaves the weapon task running.
        weapons.interruptMelee();
        weapons.fadeThrowOnHit();
        view.playHitReaction(hit.clip,direction===0?event.attackerHandle:undefined);
      }else if(!view.gettingHit)view.playReaction(hit.clip);
      knockPlayer(hit.force,event.from);
    }
  };
  /** CEventDamage::ComputeDeathAnim / ComputeDamageAnim's ApplyMoveForce on the player: the force away from the source
   * (m_fMass 70, so force × 50 / 70 m/s) and 5 up, which lifts him off his feet. */
  const knockPlayer=(force:number,from:{x:number;z:number}|undefined)=>{
    if(!(force>0)||!from)return;
    const p=sim.player.position,dx=p.x-from.x,dz=p.z-from.z,l=Math.hypot(dx,dz)||1,speed=force*50/70;
    sim.collisionPush.x+=dx/l*speed;sim.collisionPush.z+=dz/l*speed;
    sim.player.verticalSpeed=Math.max(sim.player.verticalSpeed,5/70*50);sim.player.grounded=false;
  };
  /** CDarkel::RegisterKillByPlayer's stats: a cop or dealer +1.5 respect; a Grove Street member (PED_TYPE_GANG2)
   * -5 respect and one more friendly gang member killed (and a recruited one when he was in CJ's group; the gang
   * strength message that follows is not a stat DisplayScriptStatUpdateMessage shows); any other
   * gangster +0.75 respect and one more enemy gang member killed. Kills by anyone else register nothing. */
  const registerKillByPlayer=(victim:{officer:boolean;gang?:number;pedType?:string;recruit?:boolean;modelId?:number;chrisCriminal?:boolean})=>{
    const game=mission?.runtime.game;if(!game)return;
    const {stats}=game;
    if(victim.modelId!==undefined&&victim.modelId>=0)game.registerKill(victim.modelId);
    const type=nativePedType(victim.chrisCriminal?'CRIMINAL':victim.pedType);
    if(type!==undefined)stats.pedsKilledOfThisType[type]++;
    // CDarkel::RegisterKillByPlayer counts STAT_PEOPLE_YOUVE_WASTED and STAT_KILLS_SINCE_LAST_CHECKPOINT (which a save
    // moves into STAT_TOTAL_LEGITIMATE_KILLS).
    stats.increment(STAT_PEOPLE_YOUVE_WASTED,1);stats.increment(STAT_KILLS_SINCE_LAST_CHECKPOINT,1);
    if(victim.officer||victim.pedType?.toUpperCase()==='DEALER')stats.increment(68,1.5);
    if(victim.gang===1){stats.increment(240,1);stats.decrement(68,5);if(victim.recruit)stats.increment(163,1);}
    else if(victim.gang!==undefined){stats.increment(239,1);stats.increment(68,.75);}
  };
  const registerWreckOccupant=(model:number|string|undefined,pedType:string|undefined,rider?:ScriptRider,recruit=false)=>{
   if(rider){registerKillByPlayer({...scriptRiderKillInfo(rider),recruit:npcInPlayerGroup(rider)});return;}
   registerKillByPlayer({...pedTypeInfo({pedType:pedType??(model===undefined?undefined:pedestrians?.pedModelStats(model)?.pedType)}),
    modelId:typeof model==='string'?pedestrians?.modelIdByName(model):model,recruit});
  };
  const registerPopulationWreckOccupant=(model:string,pedType:string,seat?:PopulationScriptSeat)=>
   registerWreckOccupant(model,pedType,seat?borrowedPopulationSeats.get(seat)?.rider:undefined);
  vehicleDestroyed.report=(kind,vehicle,countVehicle=true)=>{
    if(kind==='aircraft'&&vehicle.modelId===NEWS_HELI_MODEL)law.native.useNewsHeli=false;
    const game=mission?.runtime.game;if(!game)return;
    if(countVehicle){game.registerKill(vehicle.modelId);game.stats.increment(kind==='aircraft'?124:kind==='boat'?123:122,1);}
    if(kind==='road')carEntry.wreckPassengers(vehicle,rider=>{
     const type=(rider.keep as {pedType?:string}|undefined)?.pedType??(rider.gang===undefined?undefined:`GANG${rider.gang+1}`);
     const model=pedestrians?.modelNameForRef(rider.modelRef);
     registerWreckOccupant(model,type,undefined,rider.follow&&!rider.diedInSeat);
    });
    // KillPedsInVehicle registers every ped still seated at the wreck, including a corpse.
    for(const rider of scriptRiders){
      if(rider.car!==vehicle||rider.gone||rider.offset)continue;
      registerKillByPlayer({...scriptRiderKillInfo(rider),recruit:npcInPlayerGroup(rider)});
      if(!rider.populationSeat&&respondToVehicleDeath(rider)){
       rider.seatedDeathAt=gameTimeMs;
       recordRiderVehicleEvent(rider,EVENT.vehicleDied);
      }
    }
    if(playerRide()===vehicle)registerKillByPlayer({officer:false,pedType:'PLAYER1',modelId:0});
  };
  let playerDied=false;
  /** PlayIdleAnimations' clips, timer and CPad's untouched time. */
  let playerIdleClips:Awaited<ReturnType<typeof loadPlayerIdles>>|undefined,playerIdleRefused:object|undefined,playerIdleTouches=0,playerUntouchedMs=0;const playerIdles=new PlayerIdles();
  void afterStartPackage.then(()=>loadPlayerIdles(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href)).then(clips=>{playerIdleClips=clips;}).catch(()=>{});
  sim.onHitHead=()=>{const view=render.nativeCharacter;if(!view?.hasReaction('hit_wall'))return undefined;view.playReaction('hit_wall');return view.reactionDuration('hit_wall');};
  let quietSounds:SoundQuietEvent[]=[];
  const recordPlayerSound=(level:number,position:{x:number;y:number;z:number})=>quietSounds.push({source:'player',level,position});
  const recordNpcDoorSound=(source:object,level:number,origin:{x:number;y:number;z:number})=>
   quietSounds.push({source:borrowedPopulationSeats.get(source)?.rider??source,level,position:toNative(origin)});
  sim.onPlayerMovementSound=recordPlayerSound;
  carEntry.onPlayerDoorSound=level=>{
   const p=sim.player.position;recordPlayerSound(level,{x:p.x,y:-p.z,z:p.y+PED_ORIGIN_HEIGHT});
  };
  carEntry.onNpcDoorSound=recordNpcDoorSound;
  /** CPhysical::ApplyCollision for CJ walking into OBJECT.DAT props: loose props (uproot limit
   * below 70 x the closing speed) unfreeze, and moving ones are pushed at the ten-times-mass common speed. */
  const kickSweptProps=()=>{
    const {hits,velocity}=sim.lastMove;if(!hits.length)return;
    const p=sim.player.position,seen=new Set<number>();
    for(const handle of hits){
      const collider=sim.world.getCollider(handle),body=collider?.parent();if(!collider||!body||seen.has(body.handle))continue;
      seen.add(body.handle);
      const prop=scenePropFor(collider);if(!prop||prop.state.destroyed)continue;
      const at=body.translation(),n={x:p.x-at.x,z:p.z-at.z},l=Math.hypot(n.x,n.z);if(l<1e-4)continue;
      n.x/=l;n.z/=l;
      const ov=body.linvel(),out=pedHitsObject({closing:(velocity.x*n.x+velocity.z*n.z)/50,objectSpeed:body.isDynamic()?(ov.x*n.x+ov.z*n.z)/50:0,mass:prop.mass,elasticity:prop.elasticity,uprootLimit:prop.uprootLimit,isStatic:!body.isDynamic()});
      if(out.unfreeze&&!prop.uproot({x:0,y:0,z:0},{x:0,y:0,z:0}))continue;
      // ApplyCollision's ped branch: an unfrozen prop adds 30 to 60 to STAT_COST_OF_PROPERTY_DAMAGED.
      if(out.unfreeze)mission?.runtime.game.stats.increment(STAT_COST_OF_PROPERTY_DAMAGED,30+Math.floor(Math.random()*31));
      if(out.push&&body.isDynamic()){const dv=out.push*50,v=body.linvel();body.setLinvel({x:v.x-n.x*dv,y:v.y,z:v.z-n.z*dv},true);}
    }
  };
  /** CWorld::TriggerExplosionSectorList's object pass over OBJECT.DAT props: TryToExplode,
   * unfreezing when the blast force beats the uproot limit, ObjectDamage and the push. */
  weapons.onScorch=point=>{scorches.add(explosionScorch([point.x,-point.z,point.y]),gameTimeMs);};
  // CPad::StartShake_Distance from an explosion or the player's shot: the distance to the camera decides.
  weapons.onPadShake=(time,frequency,from)=>{const c=render.camera.position;mission?.runtime.game.pads.startShakeDistance(0,time,frequency,Math.hypot(from.x-c.x,from.y-c.y,from.z-c.z));};
  weapons.onPadShakeDirect=(time,frequency)=>{mission?.runtime.game.pads.startShake(0,time,frequency,0,gameTimeMs);};
  weapons.onCamShake=(strength,from)=>{const cam=mission?.runtime.game.camera;if(!cam)return;if(from){const c=render.camera.position;cam.camShake(strength,Math.hypot(from.x-c.x,from.y-c.y,from.z-c.z),gameTimeMs);}else cam.camShakeNoPos(strength,gameTimeMs);};
  render.shake=()=>mission?.runtime.game.camera.shakeLeft(gameTimeMs)??0;
  render.scriptShake=()=>mission?.runtime.game.camera.scriptShakeAt(gameTimeExact);
  weapons.onExplosion=(point,params,byPlayer)=>{
    // The script's objects in the blast: ObjectDamage(WEAPON_EXPLOSION) from whoever set it off, 300 x falloff for
    // one the blast frees and the falloff alone for one it leaves static. The record keeps the object in place.
    if(mission&&scriptObjectViews){
      const objects=mission.runtime.game.objects;
      for(const object of mission.scriptObjects()){
        if(!object.usesCollision||!scriptObjectViews.bodyOf(object.handle))continue;
        const falloff=explosionFalloff(params.radius,Math.hypot(object.position.x-point.x,object.position.z-point.y,-object.position.y-point.z));if(!falloff)continue;
        const values=objectDefValues(object.model),freed=!object.isStatic||explosionUnfreezes(params.force,values?.uprootLimit??0);
        objects.damage(object.handle,freed?300*falloff:falloff,51,byPlayer?'player':'other');
      }
    }
    const scene=importedScene;if(!scene)return;
    const fromNative=(v:{x:number;y:number;z:number})=>({x:v.x,y:v.z,z:-v.y});
    const seen=new Set<number>();
    for(const [handle,source] of [...scene.sources]){
      if(!source.placement)continue;
      const collider=sim.world.getCollider(handle),body=collider?.parent();if(!collider||!body||!body.isEnabled()||seen.has(body.handle))continue;
      const at=body.isDynamic()?body.translation():(()=>{const [x,y,z]=source.placement!.position;return {x,y:z,z:-y};})();
      const falloff=explosionFalloff(params.radius,Math.hypot(at.x-point.x,at.y-point.y,at.z-point.z));if(!falloff)continue;
      // TriggerExplosionSectorList: a static glass object inside the blast whose uproot limit the explosion beats
      // answers with CGlass::WindowRespondsToExplosion instead of coming loose.
      const pane=glassWindowAt(handle);
      if(pane){
        seen.add(body.handle);
        const limit=(localObjectDefs??resolvedObjectDefs)?.get(source.modelName.toLowerCase())?.values.uprootLimit??0;
        if(pane.state.brokenAltogether||body.isDynamic()||!explosionUnfreezes(params.force,limit))continue;
        const blast=toNative(point),[x,y,z]=source.placement.position,response=windowRespondsToExplosion([x,y,z],[blast.x,blast.y,blast.z]);
        if(response==='crack')pane.state.hasBrokenGlass=true;
        else if(response)breakWindow(handle,response.damageIntensity,response.moveSpeed,response.point,response.max1Section);
        continue;
      }
      const prop=scenePropFor(collider);if(!prop||prop.state.destroyed)continue;
      seen.add(body.handle);
      // CObject::TryToExplode for causes-explosion props (petrol pumps), once.
      prop.tryToExplode?.();
      const hitPoint={x:at.x,y:at.y,z:at.z},up={x:0,y:1,z:0};
      if(!body.isDynamic()){
        // bar_barrier10 and bar_barrier12 (MI_FENCE, MI_FENCE2) always come loose.
        const fence=/^bar_barrier1[02]$/i.test(source.modelName);
        if(!fence&&!explosionUnfreezes(params.force,prop.uprootLimit)){
          // Left static: ObjectDamage(min(1, 2 (radius - distance) / radius)).
          prop.damaged({result:objectDamage(prop.state,falloff,prop.effect,prop.colDamageMultiplier),damage:falloff,point:hitPoint,normal:up});
          continue;
        }
        if(!prop.uproot({x:0,y:0,z:0},{x:0,y:0,z:0},'explosion'))continue;
      }
      const v=body.linvel(),dir=explosionDirection(toNative(point),toNative(at));
      const hit=explosionOnObject({falloff,force:params.force,direction:dir,mass:prop.mass,turnMass:prop.turnMass,moveSpeed:toNative({x:v.x/50,y:v.y/50,z:v.z/50}),boundRadius:scene.placementRadius(handle)??.5,disableCollisionForce:prop.mass>=99998});
      if(hit.move&&body.isDynamic()){
        const move=fromNative(hit.move);body.applyImpulse({x:move.x*50,y:move.y*50,z:move.z*50},true);
        // ApplyTurnForce at half the bounding radius above the centre of mass.
        const f=fromNative(hit.turn!.impulse),arm=fromNative(hit.turn!.arm);
        body.applyTorqueImpulse({x:(arm.y*f.z-arm.z*f.y)*50,y:(arm.z*f.x-arm.x*f.z)*50,z:(arm.x*f.y-arm.y*f.x)*50},true);
      }
      if(prop.state.destroyed)continue;
      prop.damaged({result:objectDamage(prop.state,hit.damage,prop.effect,prop.colDamageMultiplier),damage:hit.damage,point:hitPoint,normal:up});
    }
  };
  /** Streaming and the pause menu can hold the simulation independently. */
  let terrainPause=false;
  let modelLoad:{ready:Promise<void>;startedAt:number}|undefined;
  let resumeModelLoad=false;
  let coveredModelWaitAt:number|undefined;
  const streamingPaused=()=>terrainPause||!!modelLoad||!!cutscenes?.decision;
  function suspendForStreaming(ready:Promise<void>){
    modelLoad={ready,startedAt:performance.now()};
    // Keep input disabled through the physics steps before the next script
    // frame. CLEAR_CUTSCENE may have just given the player control back.
    resumeModelLoad=true;
    clock.reset();sound.setPlaying(false);
    const finish=(failed:boolean)=>{
      if(!alive||modelLoad?.ready!==ready)return;
      modelLoad=undefined;clock.reset();last=performance.now();
      if(failed){
        pause();menuBusy(false);hud.menuMessage('Mission data could not be loaded. Resume to retry.');
      }else sound.setPlaying(!paused&&!streamingPaused()&&!navigation?.open&&!arsenal.open);
    };
    void ready.then(()=>finish(false),()=>finish(true));
  }
  /** The safety boundary hold: the simulation stands still until the window arrives, as the original hitches while
   * CStreaming catches up, but the view, the pointer lock and held keys stay; no menu opens. */
  /** Holds so far and their total length, for the dev state. */
  const terrainHolds={count:0,ms:0,last:0};let terrainHoldStart=0;
  function terrainHold(on:boolean){
    if(on===terrainPause)return;
    terrainPause=on;clock.reset();last=performance.now();
    if(on){terrainHolds.count++;terrainHoldStart=performance.now();}else if(terrainHoldStart){terrainHolds.last=performance.now()-terrainHoldStart;terrainHolds.ms+=terrainHolds.last;terrainHoldStart=0;}
    sound.setPlaying(!streamingPaused()&&!paused&&!navigation?.open&&!arsenal.open);
    // Offline (an installed game started without a connection), only the places downloaded before are on the device.
    hud.setTerrainNotice(on?(navigator.onLine===false?'No connection: the ground here loads once the connection is back.':'Loading nearby terrain…'):'');
  }
  function updatePlayButton() {
    hud.button('play').disabled=menuLoading||playUnavailable||graphicsLost;
  }
  const sceneDialog=hud.element.querySelector<HTMLDialogElement>('dialog[aria-labelledby="scene-error-title"]')!;
  const sceneContinue=sceneDialog.querySelector<HTMLButtonElement>('[data-scene-continue]')!;
  sceneDialog.oncancel=event=>event.preventDefault();
  sceneDialog.querySelector<HTMLButtonElement>('[data-scene-retry]')!.onclick=()=>{
    if(cutscenes?.retry())closeSceneDialog();
  };
  sceneContinue.onclick=()=>{
    cutscenes?.continueAfterFailure();
    closeSceneDialog();
  };
  function closeSceneDialog(){
    sceneDialog.close();onOverlayToggle(false);
    if(!paused)canvas.focus();
  }
  function updateSceneDialog(){
    const problem=cutscenes?.decision;
    if(sceneDialog.open){if(!problem)closeSceneDialog();return;}
    if(!problem||paused||navigation?.open||arsenal.open)return;
    const [detail,action]=problem==='audio'?['The scene audio didn’t load.','Play without audio']:
     problem==='cast'?['Some characters or objects didn’t load.','Play incomplete scene']:
      ['This story scene didn’t load.','Skip this scene'];
    sceneDialog.querySelector('p')!.textContent=detail+' Check your connection and retry to see the full scene.';
    sceneContinue.textContent=action;
    onOverlayToggle(true);sceneDialog.showModal();
  }
  const campaignActions=hud.element.querySelector<HTMLElement>('#campaign-actions')!;
  const campaignLoad=hud.button('campaign-load'),campaignDelete=hud.button('campaign-delete');
  const campaignDialog=hud.element.querySelector<HTMLDialogElement>('dialog[aria-labelledby="campaign-slot-title"]')!;
  const campaignSlots=campaignDialog.querySelector<HTMLElement>('[data-campaign-slots]')!;
  const campaignSlotTitle=campaignDialog.querySelector<HTMLElement>('#campaign-slot-title')!;
  const campaignDescription=campaignDialog.querySelector<HTMLElement>('[data-campaign-slot-description]')!;
  const campaignError=campaignDialog.querySelector<HTMLElement>('[data-campaign-slot-error]')!;
  const campaignConfirm=campaignDialog.querySelector<HTMLButtonElement>('[data-campaign-slot-confirm]')!;
  const campaignBack=campaignDialog.querySelector<HTMLButtonElement>('[data-campaign-slot-back]')!;
  function updateCampaignSlots(){
    const available=progression.checkpointSlots()?.some(slot=>slot.occupied)??false;
    campaignLoad.disabled=campaignDelete.disabled=menuLoading||!available;
    if(title)hud.button('title-resume').hidden=!available;
  }
  function loadCampaignSlot(number:number){
    const url=new URL(location.href);
    url.searchParams.set('load-slot',String(number));
    location.replace(url.href);
  }
  function openCampaignDialog(action:'new'|'load'|'delete'){
    const title=action==='new'?'New Game':action==='load'?'Load Game':'Delete Game';
    campaignSlotTitle.textContent=title;
    const choose=(focus?:number)=>{
      const slots=progression.checkpointSlots();
      campaignSlots.hidden=!slots;campaignError.hidden=!!slots;campaignConfirm.hidden=true;campaignBack.textContent='Back';
      campaignBack.onclick=()=>campaignDialog.close();
      campaignDescription.textContent=action==='load'?'Select a saved game to load.':'Select a saved game to delete.';
      if(!slots){campaignError.textContent='Save slots are unavailable. Check browser storage and try again.';campaignBack.focus();return;}
      renderCheckpointSlots(campaignSlots,slots,false,slot=>{
        campaignSlots.hidden=true;campaignConfirm.hidden=false;campaignBack.textContent='No';
        campaignConfirm.textContent=action==='load'?'Load selected game':'Delete selected game';
        const label=slot.shared?'shared room save':`slot ${slot.number}`;
        campaignDescription.textContent=action==='load'?`Load the ${label}?`:`Delete the ${label}?`;
        campaignBack.onclick=()=>choose(slot.number);
        campaignConfirm.onclick=()=>{
          if(action==='load'&&progression.checkpointSlots()?.find(s=>s.number===slot.number)?.record===slot.record){
            loadCampaignSlot(slot.number);return;
          }
          if(action==='delete'&&progression.deleteCheckpoint(slot)){
            campaignDialog.close();updateCampaignSlots();hud.menuMessage(`${slot.shared?'Shared room save':`Slot ${slot.number}`} deleted.`);return;
          }
          campaignError.textContent='The slot could not be opened or changed. Go back and select it again.';campaignError.hidden=false;
        };
        campaignBack.focus();
      },slot=>action==='delete'&&!!slot.shared&&!party.isHost);
      const preferred=focus===undefined?undefined:campaignSlots.querySelectorAll('button')[focus-1];
      (preferred&&!preferred.disabled?preferred:campaignSlots.querySelector<HTMLButtonElement>('button:enabled')??campaignBack).focus();
    };
    campaignDialog.showModal();
    if(action==='new'){
      campaignSlots.hidden=true;campaignError.hidden=true;campaignConfirm.hidden=false;
      campaignDescription.textContent='Start a new game? Your saved games will be kept.';
      campaignBack.textContent='No';campaignBack.onclick=()=>campaignDialog.close();
      campaignConfirm.textContent='Start new game';
      campaignConfirm.onclick=()=>{
        // A stale slot URL may have loaded partial progress before the
        // checkpoint was rejected. Only that case needs a clean document.
        if(progression.hadSave){
          const u=new URL(location.href);u.searchParams.set('new-game','1');location.replace(u.href);return;
        }
        campaignDialog.close();play();
      };
      campaignBack.focus();
    }else choose();
  }
  campaignDialog.addEventListener('close',()=>{
    if(started)return;
    const trigger=campaignSlotTitle.textContent==='Load Game'?campaignLoad:campaignSlotTitle.textContent==='Delete Game'?campaignDelete:hud.button('campaign-new');
    (trigger.disabled?hud.button('campaign-new'):trigger).focus({preventScroll:true});
  });
  let titleIntro:HTMLDialogElement|undefined;
  let introSeen=false;
  function showCampaignActions(open:boolean,runIntro=true){
    if(open&&runIntro&&!introSeen&&import.meta.env.TITLE_MOVIES.length){
      introSeen=true;
      const base=new URL(`${import.meta.env.BASE_URL}play/movies/`,location.href);
      titleIntro=showTitleIntro(import.meta.env.TITLE_MOVIES.map((name:string)=>new URL(name,base)),sound.settings,()=>{
        titleIntro=undefined;
        showCampaignActions(true);
      });
      return;
    }
    if(open)hud.closeTitlePage();
    title?.show(open?'game':'home');
    campaignActions.hidden=!open;
    if(open){
      updateCampaignSlots();
      if(!document.hidden)void sound.startTitleMusic(new URL(`${import.meta.env.BASE_URL}play/audio/title/`,location.href));
    }else sound.stopTitleMusic();
    hud.button('play').setAttribute('aria-expanded',String(open));
    (open?hud.button('campaign-new'):hud.button('play')).focus({preventScroll:true});
  }
  function menuBusy(busy: boolean) {
    menuLoading=busy;
    hud.element.querySelectorAll<HTMLButtonElement>('.menu-actions button').forEach(button => button.disabled = busy);
    if(!busy&&!campaignActions.hidden)updateCampaignSlots();
    updatePlayButton();
  }
  // Escape closes the map, leaves the pause menu as the original's does when the game can be resumed, and otherwise pauses.
  const input = new Input(canvas, () => {
    if(sceneDialog.open)return;
    if(titleIntro){titleIntro.close();return;}
    if(saveDialog.open){saveDialog.close();return;}
    if(campaignDialog.open){campaignDialog.close();return;}
    if(!started&&!campaignActions.hidden){showCampaignActions(false);return;}
    if(!started&&(hud.closeTitlePage()||title?.back()))return;
    const resume=hud.button('play');
    if(navigation?.open)navigation.toggle(false);
    // The Escape that just let a locked pointer go (and paused) is not also a request to resume.
    else if(paused&&started&&!resume.hidden&&!resume.disabled&&performance.now()-lockLostAt>300)play();
    else pause();
  });
  const walkHeld=()=>input.down('AltLeft')||input.down('AltRight');
  weapons.meleeRunHeld=()=>{
    const {x,y}=input.axes();
    return (x!==0||y!==0)&&!walkHeld();
  };
  // A game controller, as the iOS and Android port takes one: it holds the keys (src/input/GamepadInput), the touch
  // controls stand aside once it is played and come back at a touch, and under a menu its D-pad and cross work the menu.
  const gamepad=new GamepadInput(input);let lastTouchAt=-Infinity,lastKeyAt=-Infinity;
  /** A keyboard played on a touch screen (a tablet's, or one paired with a phone): its last key the game reads, not a
   * volume or media key nor one typed into a field. While it is played the touch buttons give way to it, as to a pad. */
  let lastKeyboardAt=-Infinity,keysPlayed=false;
  const GAME_KEY=/^(Key[A-Z]|Digit|Numpad|Arrow|Space|Shift|Control|Alt|Tab|Enter|Escape|Backquote|Page|Home|End|CapsLock|Backspace|Delete|Insert)/;
  /** Keys walking while a finger looks: a drag on the right leaves the buttons away; a tap there, or any touch elsewhere,
   * brings them back. */
  let lookTouch:{id:number;x:number;y:number;moved:boolean}|undefined;
  /** Fingers on the glass and the last touch, for the screen's idle time (screenIdle). */
  let fingersDown=0,lastTouchActivityAt=performance.now();
  const onTouchStart=(e:TouchEvent)=>{fingersDown=e.touches?.length??fingersDown+1;lastTouchActivityAt=performance.now();const t=e.changedTouches?.[0];
   if(keysPlayed&&t&&(e.target as Element|null)?.closest?.('.touch-look')){lookTouch={id:t.identifier,x:t.clientX,y:t.clientY,moved:false};return;}
   lastTouchAt=performance.now();};
  const onTouchMove=(e:TouchEvent)=>{lastTouchActivityAt=performance.now();const look=lookTouch;if(!look)return;for(const t of e.changedTouches)if(t.identifier===look.id&&Math.hypot(t.clientX-look.x,t.clientY-look.y)>12)look.moved=true;};
  const onTouchEnd=(e:TouchEvent)=>{fingersDown=e.touches?.length??Math.max(0,fingersDown-1);lastTouchActivityAt=performance.now();const look=lookTouch;if(!look)return;for(const t of e.changedTouches)if(t.identifier===look.id){if(!look.moved)lastTouchAt=performance.now();lookTouch=undefined;}};
  window.addEventListener('touchstart',onTouchStart,{passive:true,capture:true});window.addEventListener('touchmove',onTouchMove,{passive:true,capture:true});
  for(const type of ['touchend','touchcancel'] as const)window.addEventListener(type,onTouchEnd,{passive:true,capture:true});
  const onKeyOrMouse=(e:Event)=>{lastKeyAt=performance.now();
   if(e instanceof KeyboardEvent&&GAME_KEY.test(e.code)&&!e.metaKey&&!(e.target instanceof HTMLElement&&e.target.closest('input[type=text],input[type=search],textarea,[contenteditable]')))lastKeyboardAt=lastKeyAt;};
  for(const type of ['keydown','mousedown'] as const)window.addEventListener(type,onKeyOrMouse,{passive:true,capture:true});
  /** The help's control names: a played controller's buttons until a key, a click or a touch, and an aircraft's flying. */
  let namingPad:'playstation'|'xbox'|undefined,namingFlying=false,namingBicycle=false,namingVehicle=false,namingJetpack=false,namingMenu=false;
  /** The D-pad moves between the open menu's controls (the arsenal's, the map's, or the pause menu's) and cross presses. */
  const padMenu=(move:number,select:boolean)=>{
   if(titleIntro){if(select)titleIntro.close();return;}
   const root=sceneDialog.open?sceneDialog:saveDialog.open?saveDialog:campaignDialog.open?campaignDialog:arsenal.open?arsenal.element:navigation?.open?hud.element.querySelector<HTMLElement>('.world-map-panel'):hud.menu;if(!root)return;
   const controls=[...root.querySelectorAll<HTMLElement>('button,select,input,a[href]')].filter(c=>c.offsetParent!==null&&!(c as HTMLButtonElement).disabled);
   if(!controls.length)return;
   const at=controls.indexOf(document.activeElement as HTMLElement);
   if(move){controls[at<0?0:(at+move+controls.length)%controls.length].focus({preventScroll:false});return;}
   if(select)(at<0?controls[0]:controls[at]).click();
  };
  // Phones and tablets: a stick, a camera drag and buttons over the game, feeding the same Input.
  /** The vehicle pictured on Enter. Bound searches by game time across display rates. */
  let touchEntry:EntryTarget|undefined,nextEntrySearchMs=0;
  let touchCarry:'Pick up'|'Put down'|undefined;
  // Use the same action for the live control and the tutorial when changing rides.
  const offersBunnyHop=()=>!!fleet?.occupiedBike&&BMX_MODELS.has(fleet.occupiedBike.modelId);
  /** The target the touch aim assist last eased onto, kept while it stays near the crosshair. */
  let aimAssistHandle:number|undefined;
  let touchPanel:{element:HTMLElement;display:HTMLElement;refresh():void}|undefined;
  const touch=touchScreen?new TouchControls(input,hud.element,{pause:()=>input.onPause(),arsenal:directPlay?()=>{if(!paused&&!navigation?.open)arsenal.toggle(true);}:undefined,playOn:()=>{hud.menu.inert=false;if(started&&paused)play();}},touchSettings,next=>{touchSettings=next;saveTouchSettings(next);useTouchControlNames(true,next.steering);hud.refreshHelp();applyVisualEffects();}):undefined;
  if(touch)carEntry.onLocked=text=>{if(!hud.messageShowing)hud.message(text,1800);};
  /** The touch settings' population share (peds through the density multiplier, cars through the fleet's traffic scale). */
  const touchPopulation=()=>touch?DENSITY_SCALE[touchSettings.density]:1;
  /** The touch controls keep a phone's screen on while the game plays (src/input/screenAwake). */
  const screenAwake=touch?new ScreenAwake():undefined;
  /** Opened from the home screen (read before the game's own fullscreen): its storage is asked to be kept at the first play. */
  const installedAtLaunch=openedInstalled();let storageAsked=false;
  /** Whether the lock was let go for a phone left untouched mid-game (screenIdle), to be taken again at its next touch. */
  let screenIdled=false,screenIdleMs=SCREEN_IDLE_MS;
  // The touch settings' Resolution: the screen's own density, up to twice the CSS pixel, when asked for; under it a
  // step of the adaptive resolution while the game falls behind (not under automation, whose pictures are compared).
  const quality=touch&&!navigator.webdriver?new TouchQuality(touchSettings):undefined;
  function applyResolution(){if(touch)render.setPixelRatio(scaledRatio(resolutionRatio(touchSettings.resolution,devicePixelRatio),quality?.scale??1));}
  // A taken pad shake, felt: a played pad rumbles for its time at its strength; a touch screen vibrates for half of it,
  // as the iOS port halves StartShake's time for a phone (an iPhone ticks once).
  const touchShake=touch?touchHaptic():undefined;
  function padShake(pad:number,time:number,frequency:number){
    if(pad!==0)return;
    if(gamepad.lastUsed>lastTouchAt)gamepad.rumble(time,Math.min(1,frequency/255));
    else if(touchShake&&touchSettings.vibration)touchShake(time/2);
  }
  const onOverlayToggle=(open:boolean)=>{
    // A phone can turn upright while the map or save slots hold play.
    // Check before resuming audio or giving focus back to the street.
    if(!open&&!paused)onUpright();
    last=performance.now();clock.reset();input.clear();padsAfterPause=true;
    quality?.pause(last);
    sound.setPlaying(!paused&&!streamingPaused()&&!navigation?.open&&!arsenal.open);
    if(open)releaseLockForOverlay();
  };
  arsenal.onToggle=onOverlayToggle;
  if(navigation)navigation.onToggle=open=>{
    onOverlayToggle(open);
    if(!mapFromPause)return;
    if(!open)mapFromPause=false;
    hud.setMenu(!open);
    if(!open)hud.button('menu-map').focus({preventScroll:true});
  };
  function applyMeasuredQuality(next:typeof touchSettings){
    const lowered=touchSettings.effects!==next.effects;
    touchSettings=next;saveTouchSettings(next);touch?.apply(next);
    if(!lowered)return;
    applyVisualEffects();applyResolution();touchPanel?.refresh();
    hud.setGraphicsNotice('Graphics lowered. Adjust in Pause → Display.');
  }
  // The help box draws the buttons it names: a touch button's glyph beside its name, as the mobile ports' help shows the
  // widget itself, and a played pad's face buttons as their symbols, as the PS2 original's did.
  hud.decorateHelp=(box,text)=>showHelpIcons(box,text,controlsNamedIn(text),controlNameOf,controlNaming());
  // A phone keeps less of the streamed world it has left behind, textures counted (ModelObjects RETAINED_MODELS), and
  // one that says it has 2 GB or less half that again.
  // It keeps fewer of the world's decoded chunks too, in the page and in the streaming worker: 24 MB each (16 at 2 GB or
  // less) against 64, about 85 MB less over a drive, for a third more chunks inflated again from Cache Storage.
  const deviceMemory=(navigator as Navigator&{deviceMemory?:number}).deviceMemory??8;
  const weakDevice=deviceMemory<=2;
  if(touch||desktopPreset)setRetainedModels(weakDevice?16*1024*1024:32*1024*1024,true);
  const worldChunkBudget=touch||desktopPreset?(weakDevice?16:24)*1024*1024:undefined;
  if(worldChunkBudget!==undefined)setChunkCacheBudget(worldChunkBudget);
  // A touch screen's help is the iOS port's wording of it ("Tap ENTER to use this machine"), its own chunk, fetched beside
  // the touch controls.
  if(touch)void import('./assets/touchGxtText').then(({TOUCH_GXT_TEXT})=>{setTouchText(TOUCH_GXT_TEXT);hud.refreshHelp();}).catch(error=>console.warn('Touch help text unavailable.',error));
  if(touch){document.documentElement.classList.add('touch');useTouchControlNames(true,touchSettings.steering);applyResolution();
   // The pause menu's Controls panel holds the touch settings.
   // Adjust controls leaves the menu for the buttons themselves, the game still held, and comes back to it on Done.
   // A script menu's line takes a tap on a touch screen, as the port's menus do: a tap lights it, and a tap on the lit
   // one chooses it (Select, the pad's cross, for a frame).
   {const menusEl=hud.element.querySelector<HTMLElement>('.script-menus')!;
    menusEl.addEventListener('pointerdown',e=>{
     const menus=mission?.runtime.game.menus,id=menus?.currentMenuInUse??-1,menu=id>=0&&menus?.inUse[id]?menus.menus[id]:undefined;
     if(!menu||!menu.interactive[0]||paused)return;
     const r=menusEl.getBoundingClientRect(),row=menuItemAt(menu,(e.clientX-r.left)/r.width*640,(e.clientY-r.top)/r.height*448);
     e.preventDefault();e.stopPropagation();
     if(row===undefined||!menu.selectable[row]||menu.type!==1&&!menu.rowTitles[0][row])return;
     if(row===menu.selectedRow){input.hold('MenuSelect','scriptMenu');input.releaseAfterFrame('MenuSelect','scriptMenu');}
     else{menu.selectedRow=row;menus!.onSound?.('highlight');}
    });}
   touchPanel=touchSettingsPanel(()=>touchSettings,next=>{
    if(next.qualityChosen&&next.wheelMeasured&&next.flightMeasured)hud.setGraphicsNotice('');
    quality?.change(next);touchSettings=next;saveTouchSettings(next);touch.apply(next);useTouchControlNames(true,next.steering);hud.refreshHelp();applyMouseSettings();applyResolution();applyVisualEffects();},
    ()=>{hud.setMenu(false);armBackButton();touch.adjust(()=>{hud.setMenu(true);touchPanel?.refresh();});});hud.element.querySelector('.controls-panel')?.prepend(touchPanel.element);hud.element.querySelector('.display-panel')?.prepend(touchPanel.display);
   // A phone's short screen puts the touch buttons where the PC HUD's wanted stars sit (175 px down): they hang under
   // the clock, money and bars instead, wherever those end.
   {const status=hud.element.querySelector<HTMLElement>('.status');
    if(status){const place=()=>hud.element.style.setProperty('--status-bottom',`${Math.round(status.getBoundingClientRect().bottom-hud.element.getBoundingClientRect().top)}px`);
     const watch=new ResizeObserver(place);watch.observe(status);watch.observe(hud.element);place();}}}
  const cheats=CHEATS;
  let pendingCheatRoster:PopulationTheme|undefined;
  const writeCheatRoster=(theme:PopulationTheme)=>{
    if(pedestrians)void pedestrians.applyPopulationTheme(theme);
    else pendingCheatRoster=theme;
  };
  const disableConflictingCheats=(except:CheatName)=>{
    for(const name of ['beachParty','cheapTraffic','fastTraffic','funhouse','countryTraffic'] as const){
      if(name===except||!cheats.isActive(name))continue;
      if(name==='cheapTraffic'||name==='fastTraffic')cheats.disable(name);
      else applyCheat(name);
    }
  };
  /** CTimer::ms_fTimeScale shared by scripts, recovery and cheats. A unique stunt jump's 0.3 overrides it and ResetTimeScale
   * afterwards puts it back to 1. */
  let gameplayTimeScale=1,stuntSlow=false;
  /* CSpecialFX's snapshot after a photo (bSnapShotActive, SnapShotFrames): for 20 frames the game stands still
   * (SetTimeScale(0)), frames 1 to 9 add a white quad of 255 − 255 × frame / 10 over the screen (ONE / ONE), and then
   * ResetTimeScale puts the time scale back to 1. Counted in real frames of 1/30 s, since the game's own time stops. */
  let snapShotClock:number|undefined;
  const snapShotFlash=document.createElement('div');
  snapShotFlash.style.cssText='position:fixed;inset:0;pointer-events:none;mix-blend-mode:plus-lighter;display:none;z-index:5';
  document.body.appendChild(snapShotFlash);
  const stepSnapShot=(realSeconds:number)=>{
    if(snapShotClock===undefined)return;
    snapShotClock+=realSeconds;const frame=Math.floor(snapShotClock*30)+1;
    if(frame>20){snapShotClock=undefined;gameplayTimeScale=1;snapShotFlash.style.display='none';return;}
    const shade=frame<10?(255-Math.trunc(255*frame/10))&255:0;
    snapShotFlash.style.display=shade?'block':'none';if(shade)snapShotFlash.style.background=`rgb(${shade},${shade},${shade})`;
  };
  const timeScale=()=>{if(snapShotClock!==undefined)return 0;const stunt=stuntJumps?.timeScale??1;if(stunt!==1){stuntSlow=true;return stunt;}if(stuntSlow){stuntSlow=false;gameplayTimeScale=1;}return gameplayTimeScale;};
  /** CCheat::ApplyCheat (0x438370): the cheat functions of Cheat.cpp for the systems this port has. Cheats without a
   * function, or whose effect is not ported, only toggle (CCheat::Toggle); fat, muscle, skinny, jetpack and max stamina
   * do nothing yet. */
  const rebuildPlayerUnlessDriving=()=>{if(!(worldCar?.occupied||fleet?.occupiedPlane||fleet?.occupiedBoat||fleet?.occupiedBike||carEntry.seated))rebuildPlayerIfNeeded();};
  const applyCheat=(cheat:CheatName)=>{
    const player=sim.player,inventory=weapons.inventory,before=inventory.selected;
    const vehicle=(model:number)=>{if(render.lighting.area===0&&fleet)void fleet.spawnCheatVehicle(model,player.position,player.heading);};
    const vehicles:Partial<Record<CheatName,number>>={rhino:432,bloodringBanger:504,rancher:505,hotringA:502,hotringB:503,romero:442,stretch:409,trashmaster:408,caddy:457,
      hydra:520,vortex:539,hunter:425,quad:471,tanker:514,dozer:486,stuntPlane:513,monsterTruck:556};
    // CPed::GiveWeaponSet1 (sets 2 and 3 are the gta-reversed reconstructions).
    const sets:Partial<Record<CheatName,readonly (readonly [number,number])[]>>={weaponSet1:[[1,1],[5,1],[18,10],[22,100],[25,50],[28,150],[30,120],[33,25],[35,200],[41,200]],
      weaponSet2:[[4,0],[16,10],[24,40],[26,40],[32,150],[31,150],[34,21],[37,500],[42,200]],weaponSet3:[[9,0],[39,5],[23,40],[27,30],[29,100],[31,150],[36,200]]};
    // CPed::GiveWeaponSet1/2/3 call GiveWeapon, which never changes the active slot: the fists stay in hand.
    if(sets[cheat])for(const [weapon,ammo] of sets[cheat]!)inventory.give(weapon,ammo,false);
    else if(vehicles[cheat])vehicle(vehicles[cheat]!);
    else switch(cheat){
      // MoneyArmourHealthCheat, then HealthCheat: full health, and the player's vehicle at 1000 with its fire out and fixed.
      case 'moneyArmourHealth':{
        // m_nMaxArmour and m_nMaxHealth, which the paramedic and vigilante rewards raise.
        const info=mission?.runtime.game.playerInfo;sim.money+=250000;player.armour=info?.maxArmour??100;player.health=info?.maxHealth??100;
        const car=worldCar?.occupied?worldCar:fleet?.occupied;if(car){car.health=1000;car.burnTimer=0;car.fix();}
        const bike=fleet?.occupiedBike;if(bike){bike.health=1000;bike.burnTimer=0;}
        // FindPlayerVehicle() of any type takes 1000 health: aircraft (CAutomobiles, their burn timer cleared) and boats too.
        const plane=fleet?.occupiedPlane;if(plane&&plane.health>0){plane.health=1000;plane.burnTimer=0;}
        const boat=fleet?.occupiedBoat;if(boat&&!boat.wrecked){boat.health=1000;boat.burnTimer=0;}
        break;
      }
      // CWanted::CheatWantedLevel: past the script's maximum it first raises the maximum.
      case 'wantedLevelUp':{const level=Math.min(law.level+2,6);if(level>law.native.maximumWantedLevel)law.native.setMaximumWantedLevel(level);law.setLevel(level);break;}
      case 'wantedLevelDown':law.setLevel(0);break;
      case 'sixStars':if(6>law.native.maximumWantedLevel)law.native.setMaximumWantedLevel(6);law.setLevel(6);break;
      case 'neverWanted':law.setLevel(0);cheats.toggle(cheat);break;
      // CWeather::ForceWeatherNow.
      case 'sunnyWeather':weather.forceWeatherNow(WEATHER.sunnyLA);break;
      case 'extraSunnyWeather':weather.forceWeatherNow(WEATHER.extraSunnyLA);break;
      case 'cloudyWeather':weather.forceWeatherNow(WEATHER.cloudyLA);break;
      case 'rainyWeather':weather.forceWeatherNow(WEATHER.rainyCountry);break;
      case 'foggyWeather':weather.forceWeatherNow(WEATHER.foggySF);break;
      case 'thunderstorm':weather.forceWeatherNow(WEATHER.rainyCountry);weather.rain=1;weather.wind=1;break;
      case 'sandstorm':weather.forceWeatherNow(WEATHER.sandstormDesert);break;
      case 'fasterGameplay':if(gameplayTimeScale<4)gameplayTimeScale*=2;break;
      case 'slowerGameplay':if(gameplayTimeScale>.25)gameplayTimeScale/=2;break;
      // MidnightCheat stops the clock at midnight; DuskCheat stops it where it is and puts it at 21:00 when turned off.
      case 'alwaysMidnight':cheats.toggle(cheat);if(cheats.isActive(cheat))sim.timeMinutes=0;break;
      case 'orangeSky':cheats.toggle(cheat);if(!cheats.isActive(cheat))sim.timeMinutes=21*60;break;
      case 'blackTraffic':cheats.toggle(cheat);if(cheats.isActive(cheat))cheats.disable('pinkTraffic');break;
      case 'pinkTraffic':cheats.toggle(cheat);if(cheats.isActive(cheat))cheats.disable('blackTraffic');break;
      // An unarmed 1000-point hit to the torso.
      case 'suicide':sim.damagePlayer(1000,false,{weapon:0});break;
      case 'parachute':inventory.give(46,0);inventory.select(46);break;
      // GivePlayerGoodiesWithPickUpMI(adrenaline) when turned on; ClearAdrenaline when turned off.
      // GivePlayerGoodiesWithPickUpMI reports AE_FRONTEND_PICKUP_ADRENALINE; ClearAdrenaline resets the time scale too.
      case 'adrenaline':cheats.toggle(cheat);if(cheats.isActive(cheat)){player.adrenaline=20;sim.resetSprintEnergy();sound.frontend(AE_FRONTEND.pickupAdrenaline);}else{player.adrenaline=0;gameplayTimeScale=1;}break;
      // A Micro Uzi with 150 rounds when the SMG slot's weapon is WEAPON_UNARMED (an emptied SMG still fills it).
      case 'driveby':cheats.toggle(cheat);if(cheats.isActive(cheat)&&![28,29,32].some(id=>inventory.owned.has(id))){inventory.give(28,150);inventory.select(28);}break;
      case 'weaponSkills':for(let id=22;id<=31;id++)inventory.practice.set(id,1000);break;
      // VehicleSkillsCheat: driving, flying, bike and cycling skill all to 1000.
      case 'vehicleSkills':progression.drivingSkill=1000;carEntry.drivingSkill=1000;for(const stat of [160,223,229,230])mission?.runtime.game.stats.set(stat,1000);break;
      case 'blowUpCars':
        // Every valid vehicle of the pool: the script's own car with the fleet's.
        if(worldCar&&!worldCar.wrecked)worldCar.blowUp();
        for(const car of fleet?.cars??[])car.blowUp();for(const bike of fleet?.bikes??[])bike.blowUp();for(const boat of fleet?.boats??[])boat.blowUp();
        for(const plane of fleet?.planes??[])plane.damage(plane.health);
        break;
      // CCheat::JetpackCheat: the player is given CTaskSimpleJetPack unless he already has one. It is not a toggle.
      case 'jetpack':sim.startJetPack();break;
      // CCheat::FatCheat, MuscleCheat and SkinnyCheat set the body stats and, unless the player is driving
      // (PEDSTATE_DRIVING), CClothes::RebuildPlayer him at once: the fat, muscular or plain motion group takes over on the
      // spot. The body shape itself has no port; StaminaCheat only sets its stat.
      case 'fat':mission?.runtime.game.stats.set(21,1000);rebuildPlayerUnlessDriving();break;
      case 'muscle':mission?.runtime.game.stats.set(23,1000);rebuildPlayerUnlessDriving();break;
      case 'skinny':mission?.runtime.game.stats.set(21,0);mission?.runtime.game.stats.set(23,0);rebuildPlayerUnlessDriving();break;
      case 'maxStamina':mission?.runtime.game.stats.set(22,1000);break;
      case 'elvis':case 'gangMembers':case 'loveConquersAll':
        cheats.toggle(cheat);if(cheats.isActive(cheat))writeCheatRoster(cheat);break;
      case 'beachParty':case 'countryTraffic':{
        cheats.toggle(cheat);
        if(!cheats.isActive(cheat))break;
        writeCheatRoster(cheat);
        if(cheat==='beachParty')weather.forceWeatherNow(WEATHER.extraSunnyLA);
        disableConflictingCheats(cheat);
        break;
      }
      case 'cheapTraffic':case 'fastTraffic':
        cheats.toggle(cheat);if(cheats.isActive(cheat))disableConflictingCheats(cheat);break;
      case 'villagePeople':
        cheats.toggle(cheat);
        if(cheats.isActive(cheat)){
          cheats.disable('everyoneArmed');
          applyCheat('bounty');
        }else{
          writeCheatRoster(cheat);
          applyCheat('bounty');
          cheats.enable('everyoneArmed');
        }
        break;
      case 'funhouse':case 'ninja':{
        cheats.toggle(cheat);
        if(cheats.isActive(cheat)){
          if(cheat==='funhouse')postEffects.heatHazeFX=false;
          else cheats.disable('blackTraffic');
          break;
        }
        // The pinned routines write these rosters on deactivation, including conflict-triggered deactivation.
        writeCheatRoster(cheat);
        disableConflictingCheats(cheat);
        if(cheat==='funhouse'){
          weather.forceWeatherNow(WEATHER.extraSunnyLA);
          postEffects.heatHazeFX=true;
        }else if(!cheats.isActive('blackTraffic')){
          cheats.enable('blackTraffic');cheats.disable('pinkTraffic');
        }
        break;
      }
      // CCheat::GangLandCheat: toggled, and CPopulation::m_bOnlyCreateRandomGangMembers follows it (the flag
      // SET_ONLY_CREATE_GANG_MEMBERS sets).
      case 'gangLand':cheats.toggle(cheat);if(mission)mission.runtime.game.population.onlyCreateRandomGangMembers=cheats.isActive(cheat);break;
      // CCheat::EverybodyAttacksPlayerCheat: toggled; turned on, every ped hates the player and sets on him.
      case 'bounty':cheats.toggle(cheat);if(cheats.isActive(cheat))pedestrians?.everybodyAttacksPlayer();break;
      default:cheats.toggle(cheat);
    }
    if(inventory.selected!==before)void weaponView.equip(inventory.selected);
  };
  input.onLetter=letter=>{
    // CCheat::DoCheats reads every key the pad sees outside the menus; the map (M) is an overlay here, so it keeps listening.
    if((paused&&!navigation?.open)||arsenal.open||loadingCheckpoint())return;
    const cheat=cheats.add(letter);if(!cheat)return;
    // AddToCheatString: CHEAT8 when the cheat was on, CHEAT1 otherwise, in the help box (CHud::SetHelpMessage);
    // STAT_TIMES_CHEATED is the cheats' own count, bound into the stat table.
    hud.help(gxtHudText(cheats.wasActive?gxtText('CHEAT8','Cheat deactivated'):gxtText('CHEAT1','Cheat activated')));
    applyCheat(cheat);
  };
  /** A script message as the HUD prints it: its text, the ~a~ string and the ~1~ numbers put in, the controls named. */
  const scriptMessageText=(m:{key:string;insert?:string;numbers:readonly number[]})=>gxtHudText(insertNumbers(gxtText(m.key,m.key).replace('~a~',m.insert?gxtText(m.insert,m.insert):''),...m.numbers));
  function pause() {
    if(saveDialog.open)return;
    if (!started) return;
    // One overlay at a time: the pause menu closes the map and the arsenal rather than opening over them.
    paused = true;
    if (navigation?.open) navigation.toggle(false);
    if (arsenal.open) arsenal.toggle(false);
    sound.setPlaying(false); clock.reset(); input.clear(); hud.setMenu(true);
    // The front end's Map page, the first of the PC's pause menu: the full map over the game, held as the map holds it
    // (with the radar switched off, the only way to it on a touch screen).
    const map=hud.button('menu-map');
    map.hidden=!navigation||!mapAllowed();
    map.onclick=()=>{
      if(!paused||!navigation||!mapAllowed())return;
      mapFromPause=true;
      navigation.toggle(true);
    };
    void screenAwake?.hold(false);touchPanel?.refresh();
    // The front end's Brief: CMessages::PreviousBriefs, newest first in the array, listed oldest first. A brief keeps
    // its text's key, and a mission's text goes with its table: lines whose text is no longer loaded are left out.
    hud.setBriefs(mission?[...mission.runtime.game.messages.previousBriefs].filter(b=>!!b&&!!loadedText()?.has(b.key)).reverse().map(b=>scriptMessageText(b!)):[],gxtText('FEH_BRI','Brief'));
    hud.button('play').textContent = 'Resume game';
    if (document.pointerLockElement) document.exitPointerLock();
  }
  /** How long the opening's black hold goes before it says it is loading. */
  const OPENING_LOADING_MS=1500;
  function play() {
    if(saveDialog.open||graphicsLost)return;
    if (!started) {
      started = true;
      title?.dispose();
      hud.menu.removeAttribute('data-title');
      campaignActions.hidden=true;
      const playButton=hud.button('play');
      playButton.onclick=play;
      playButton.removeAttribute('aria-expanded');
      playButton.removeAttribute('aria-controls');
      // A new game opens on MAIN's DO_FADE 0 0, but the script is only built once the world is there, a few seconds
      // after the button: until then the screen is held black. A checkpoint's terrain and the initial script can
      // finish in either order, so keep its fade up until both have settled.
      if (checkpoint) checkpoint.startedAt=performance.now();
      else if (walkDemo && !mission && !storyStartupMessage) openingHoldAt=performance.now();
      if (storyStartupMessage && !mission && !checkpoint) hud.message(storyStartupMessage, 10000);
      if (checkpoint||openingHoldAt!==undefined) { cameraFade.alpha = 255; cameraFade.value = 255; cameraFade.fading = false; hud.drawCameraFade(255, true); }
    }
    // Resume releases only the menu. The streaming pass runs after physics
    // and must register the destination collision before releasing its hold.
    if(pendingScriptScene&&!scriptSceneLoaded(pendingScriptScene))terrainHold(true);
    paused = false; sound.setPlaying(!streamingPaused()); last = performance.now(); clock.reset(); input.clear(); hud.setMenu(false); hud.menuMessage(''); canvas.focus();
    // A tap on the menu's button is the gesture a phone needs to go fullscreen.
    if (touch) { void goFullscreen().then(onUpright); void screenAwake?.hold(true); screenIdled=false; armBackButton(); if(!storageAsked){storageAsked=true;void keepStorage(navigator.storage,installedAtLaunch);} }
    // Terrain loading that gave up after failures in a row tries again from where the player stands.
    follower?.retry();
    const preparation=scriptScenePreparation;
    if(preparation&&!preparation.ready&&preparation.failures>=REGION_FAILURE_LIMIT){
      preparation.failures=0;
      requestScriptScenePreparation(preparation);
    }
    const transfer=savedTransfer;
    if((transfer?.kind==='script'||transfer?.kind==='restart')&&transfer.failures>=REGION_FAILURE_LIMIT){
      requestLiveTerrain({...transfer,failures:0});
    }
  }
  if(!campaign){
    updatePlayButton(); hud.button('play').textContent = 'Begin game'; hud.button('play').onclick = play;
  }
  // A phone switching apps hides the page, and may kill it later without the pagehide that saves: the progress is
  // saved as it goes.
  const onVisibility = () => { if (document.hidden) { titleIntro?.close(); sound.stopTitleMusic(); pause(); saveProgress(); } };
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide',saveProgress);
  const onBlur = () => pause(); window.addEventListener('blur', onBlur);
  // A phone's back button or gesture closes the map or the arsenal, or else pauses, as the Android port's opens its pause
  // menu: playing on touch keeps one history entry of its own for back to take, and from the menu back leaves as it
  // always does. Back in fullscreen first takes the page out of fullscreen, which pauses too; Resume takes the screen
  // again.
  let backArmed=false;
  function armBackButton(){if(backArmed)return;backArmed=true;try{history.pushState({groveStreetPlay:true},'');}catch{backArmed=false;}}
  const onPopState=()=>{if(!backArmed)return;backArmed=false;
   if(saveDialog.open){saveDialog.close();armBackButton();return;}
   // Adjusting the touch layout, back is Done: the layout is kept and the menu comes back.
   if(touch?.adjusting){touch.endAdjusting();armBackButton();return;}
   // Back closes the map or the arsenal first, as it closes a dialog, and play goes on.
   if(navigation?.open||arsenal.open){if(navigation?.open)navigation.toggle(false);if(arsenal.open)arsenal.toggle(false);armBackButton();return;}
   if(started&&!paused)pause();};
  const onFullscreenChange=()=>{if(touch&&started&&!paused&&!document.fullscreenElement)pause();};
  // A phone turned upright mid-play holds the game behind the card asking it back sideways, as switching apps does.
  const upright=touch?matchMedia('(orientation: portrait) and (max-width: 600px)'):undefined;
  const onUpright = () => {
    if (!alive || !touch) return;
    if (upright?.matches && !touch.uprightAllowed) {
      if (started && !paused && !navigation?.open) {
        pause();
        hud.menu.inert = true;
        touch.showRotatePrompt(true);
      }
    } else if (touch.showRotatePrompt(false)) {
      hud.menu.inert = false;
      hud.button('play').focus();
    }
  };
  if(touch){window.addEventListener('popstate',onPopState);document.addEventListener('fullscreenchange',onFullscreenChange);upright!.addEventListener('change',onUpright);}
  // Losing the pointer lock pauses the game, except when an overlay let it go so its controls can be clicked.
  const onLockChange = () => {
    if (document.pointerLockElement) { overlayReleasedLock = false; return; }
    if (!started) return;
    if (overlayReleasedLock) { overlayReleasedLock = false; return; }
    lockLostAt = performance.now(); pause();
  };
  document.addEventListener('pointerlockchange', onLockChange);
  const onContextLost = (event: Event) => {
    event.preventDefault();
    graphicsLost=true;
    updatePlayButton();
    pause();
    hud.menuMessage('Graphics paused. Waiting for the display to recover…');
  };
  const onContextRestored = () => {
    render.nativeShadow.invalidateCapture();
    render.resize();
    graphicsLost=false;
    updatePlayButton();
    hud.menuMessage(started?'Display recovered. Resume when ready.':'Display recovered.');
  };
  canvas.addEventListener('webglcontextlost', onContextLost); canvas.addEventListener('webglcontextrestored', onContextRestored);
  // Development only: the world streams from the dev server, so with the server gone the terrain hold waits for
  // windows that never come and the game looks frozen, Resume or not. Say so; Vite reloads the page once it is back.
  import.meta.hot?.on('vite:ws:disconnect', () => { pause(); hud.menuMessage('The local game server stopped, so the world cannot load. Start it again (npm run dev); this page reloads by itself once it is back.'); });
  // Development-only observation hook: useful for browser verification, never an alternate input path.
  if (import.meta.env.DEV) Object.assign(window, { __game: {
    /** Dev diagnostic: what each collider of the occupied native car is touching. */
    /** An entry-exit's entrance, native (x, y, z), by pool index: where a blip SET_BLIP_ENTRY_EXIT tied to it leads from outside. */
    entryExitEntrance:(index:number)=>{const e=entryExits?.pool[index];if(!e)return null;const [x,y,z]=entryExitPosition(e);return {x,y,z};},
    /** The entry-exit marker in the area CJ is in that is nearest him (native), the way out of an interior. */
    interiorExitNear:(x:number,y:number,z:number,enabledOnly=false)=>{let best:{x:number;y:number;z:number}|null=null,d=Infinity;
     for(const e of entryExits?.pool??[]){if(e.area!==render.lighting.area||enabledOnly&&!(e.flags&ENEX.ENABLE_ACCESS))continue;const [ex,ey,ez]=entryExitPosition(e),k=Math.hypot(ex-x,ey-y,ez-z);if(k<d){d=k;best={x:ex,y:ey,z:ez};}}
     return best;},
    /** The tags within `radius` of a native (x, y): position, the way the wall faces, and how far painted (255 done). */
    tagsNear:(x:number,y:number,radius:number)=>(tagManager?.tags??[]).filter(t=>Math.hypot(t.position[0]-x,t.position[1]-y)<radius).map(t=>({x:t.position[0],y:t.position[1],z:t.position[2],forward:[...t.forward],alpha:t.alpha})),
    smashedProps:()=>smashedProps.slice(),
    /** The scene's OBJECT.DAT placements whose model matches, for specs. */
    propsNamed:(pattern:string)=>{const re=new RegExp(pattern,'i'),out:{handle:number;model:string;position:number[];present:boolean;solid:boolean}[]=[];for(const [handle,source] of importedScene?.sources??[])if(source.placement&&re.test(source.modelName))out.push({handle,model:source.modelName,position:[...source.placement.position],present:!!sim.world.getCollider(handle)?.parent()?.isEnabled(),solid:!!sim.world.getCollider(handle)?.isEnabled()});return out;},
    /** CObject::TryToExplode on the placement behind a collider handle. */
    explodeProp:(handle:number)=>{const collider=sim.world.getCollider(handle);return !!collider&&!!scenePropFor(collider)?.tryToExplode?.();},
    /** Uprooted props that moved, with their current pose (renderer frame). */
    movedProps:()=>[...movedPlacements].map(([key,m])=>{
      const handle=[...(importedScene?.sources.entries()??[])].find(([,source])=>source.placement&&placementKey(source.modelName,source.placement.position)===key)?.[0];
      const body=handle===undefined?undefined:sim.world.getCollider(handle)?.parent();
      return {key,translation:m.translation,dynamic:!!body?.isDynamic(),at:body?{...body.translation()}:null};
    }),
    /** Fire the held weapon from CJ at a renderer-frame point. */
    /** The GXT text of a key, mission table included (empty when none). */
    text:(key:string)=>gxtText(key,''),
    /** CBulletTraces::AddTrace for a weapon's streak (browser space), as an NPC's shot past the camera adds it. */
    traceBullet:(from:{x:number;y:number;z:number},to:{x:number;y:number;z:number})=>{bulletTraces.addTrace(from,to,.01,300,70);},
    fireAt:(x:number,y:number,z:number)=>{const p=sim.player.position,eye={x:p.x,y:p.y+1.3,z:p.z},d={x:x-eye.x,y:y-eye.y,z:z-eye.z},l=Math.hypot(d.x,d.y,d.z)||1;return weapons.fire({origin:eye,direction:{x:d.x/l,y:d.y/l,z:d.z/l}});},
    /** The map model a collider of the installed terrain belongs to, with its kind and placement point (native). */
    colliderModel:(handle:number)=>{const s=importedScene?.sources.get(handle);if(!s)return null;const p=(s as {placement?:{position?:number[]}}).placement?.position;return {model:s.modelName,kind:s.entityKind,at:p??null};},
    /** The group button (G) with the aim held and no gun's lock-on, as a player recruits the Families member he faces:
     * what CPlayerPed::ProcessGroupBehaviour answered. */
    groupButton:()=>pedestrians?.groupControl('forward',{range:GROUP_RECRUIT_MELEE_RANGE},!mission?.runtime.game.playerInfo.groupStuffDisabled)??'none',
    /** The world car's wheel col spheres (renderer frame), as bullets test them. */
    carWheels:()=>worldCar?.wheelSpheres().map(s=>({wheel:s.wheel,center:{x:s.center.x,y:s.center.y,z:s.center.z},radius:s.radius}))??[],
    /** Add a native explosion (eExplosionType) at a renderer-frame point. */
    explodeAt:(x:number,y:number,z:number,type=0)=>{weapons.debugExplosion({x,y,z},type);return true;},
    /** Turn CJ to a renderer-frame heading (0 faces +z), with the camera behind him. */
    turnPlayer:(heading:number)=>{sim.player.heading=heading;render.yaw=heading+Math.PI;return true;},
    /** CTaskSimpleClimb::TestForClimb from where CJ stands: the native-frame hold, 'invalid', or null. */
    testClimb:(launch=true)=>{const p=sim.player.position;if(!sim.climbWorld)return null;const found=testForClimb(sim.climbWorld,{position:{x:p.x,y:-p.z,z:p.y+1},heading:sim.player.heading-Math.PI},launch);return found===undefined?null:found==='invalid'?'invalid':{kind:found.entity.kind,...found.hold};},
    /** Height of the fixed collision under a renderer-frame point, searching down from `top`. */
    /** Dev probe: renderer-frame centroids of the loaded collision faces carrying a material id (first `limit`). */
    collisionFacesOf:(material:number,limit=20)=>{const out:{x:number;y:number;z:number;model:string}[]=[];for(const [handle,record] of importedScene?.sources??[]){const s=record.source;if(s.kind!=='mesh')continue;const c=sim.world.getCollider(handle);if(!c)continue;const v=c.vertices(),t=c.translation(),q=c.rotation(),rot=new Quaternion(q.x,q.y,q.z,q.w);for(let i=0;i<s.mesh.materials.length&&out.length<limit;i++){if(s.mesh.materials[i]!==material)continue;const a=s.mesh.indices[i*3],b=s.mesh.indices[i*3+1],d=s.mesh.indices[i*3+2];const p=new Vector3((v[a*3]+v[b*3]+v[d*3])/3,(v[a*3+1]+v[b*3+1]+v[d*3+1])/3,(v[a*3+2]+v[b*3+2]+v[d*3+2])/3).applyQuaternion(rot);out.push({x:+(p.x+t.x).toFixed(1),y:+(p.y+t.y).toFixed(1),z:+(p.z+t.z).toFixed(1),model:record.modelName});}}return out;},
    /** Dev probe: how many collision faces of every loaded mesh source carry each material id. */
    /** Dev probe: how far a bullet line test from `from` along `dir` (renderer frame) reaches before it hits. */
    lineOfFire:(from:{x:number;y:number;z:number},dir:{x:number;y:number;z:number},range:number)=>weapons.lineOfFire(from,dir,range)??null,
    /** Dev probe: the first shoot-through collision face (SURFINFO shootThrough) a ring of level rays from the player (at `height` over its centre) meets. */
    shootThroughProbe:(range=60,height=.5)=>{const p=sim.player.position;for(let i=0;i<128;i++){const a=i/128*Math.PI*2,dir={x:Math.sin(a),y:0,z:Math.cos(a)},from={x:p.x,y:p.y+height,z:p.z};const hit=sim.world.castRayAndGetNormal(new RAPIER.Ray(from,dir),range,true,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,sim.playerCollider,sim.playerBody);if(hit&&worldFx.isShootThrough(hit))return {from,dir,distance:hit.timeOfImpact};}return null;},
    collisionMaterialHistogram:()=>{const h:Record<number,number>={};for(const record of importedScene?.sources.values()??[]){const s=record.source;if(s.kind!=='mesh')continue;for(const m of s.mesh.materials)h[m]=(h[m]??0)+1;}return h;},
    /** The map placements a script hid or took the collision off, by placement key. */
    scriptPlacementFlags:()=>({hidden:[...hiddenPlacements],solidless:[...solidlessPlacements]}),
    /** Script objects still passing through the car they were sorted out with. */
    sortedOutCollisions:()=>[...sortedOutCollisions.keys()],
    /** The live CCoronas slots: id, colour, intensity and where. */
    coronaSlots:()=>coronas.coronas.filter(c=>c.id).map(c=>({id:c.id,color:[...c.color],alpha:c.alpha,position:[...c.position],size:c.size,farClip:c.farClip,nearClip:c.nearClip,type:c.coronaType,flare:c.flareType,faded:c.faded,reflection:c.reflection})),
    /** Dev probe: the collision surface under a renderer-frame point (material id, face and source kind), or null. */
    surfaceAt:(x:number,z:number,top=200)=>{const hit=sim.world.castRayAndGetNormal(new RAPIER.Ray({x,y:top,z},{x:0,y:-1,z:0}),top+100,true,RAPIER.QueryFilterFlags.ONLY_FIXED);if(!hit)return null;const record=importedScene?.sources.get(hit.collider.handle);const surface=record?nativeCollisionSurface(record.source,hit):undefined;return {y:top-hit.timeOfImpact,handle:hit.collider.handle,known:!!record,model:record?.modelName??null,kind:record?.source.kind??null,material:surface?.material??null,face:surface?.faceIndex??null,featureType:hit.featureType,keys:record?Object.keys(record):[]};},
    /** What a ray between two renderer-frame points meets first (the player excluded). */
    rayBetween:(from:{x:number;y:number;z:number},to:{x:number;y:number;z:number})=>{const d={x:to.x-from.x,y:to.y-from.y,z:to.z-from.z},l=Math.hypot(d.x,d.y,d.z)||1;const hit=sim.world.castRay(new RAPIER.Ray(from,{x:d.x/l,y:d.y/l,z:d.z/l}),l,true,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,sim.playerCollider,sim.playerBody);return hit?{at:hit.timeOfImpact,of:l,scriptObject:scriptObjectViews?.objectForCollider(hit.collider.handle)??null,model:importedScene?.sources.get(hit.collider.handle)?.modelName??null,modelId:importedScene?.sources.get(hit.collider.handle)?.placement?.modelId??null,entityKind:importedScene?.sources.get(hit.collider.handle)?.entityKind??null}:null;},
    /** The first collider a ray straight down meets, and the script object it belongs to, if any. */
    rayDown:(x:number,z:number,top=200)=>{const hit=sim.world.castRay(new RAPIER.Ray({x,y:top,z},{x:0,y:-1,z:0}),top+100,true,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);return hit?{y:top-hit.timeOfImpact,scriptObject:scriptObjectViews?.objectForCollider(hit.collider.handle)??null}:null;},
    groundAt:(x:number,z:number,top=200)=>{const hit=sim.world.castRay(new RAPIER.Ray({x,y:top,z},{x:0,y:-1,z:0}),top+100,true,RAPIER.QueryFilterFlags.ONLY_FIXED);return hit?top-hit.timeOfImpact:null;},
    /** Set the game clock, in minutes after midnight. */
    setTime:(minutes:number)=>{sim.timeMinutes=((minutes%1440)+1440)%1440;return sim.timeMinutes;},
    /** Set CBirds' frame counter; the next frame after 5 (mod 512) tries a flock. */
    birdFrame:(frame:number)=>{birdFrame=frame;return true;},
    /** Put a bird at a renderer-frame point, flying along the renderer-frame direction (dx, dz). */
    placeMarkerCone:(x:number,y:number,z:number)=>{debugMarkers.push([x,-z,y]);},
    /** The lit placements in range, native. */
    /** Hides the sun's lens flare, to read what it adds to the frame. */
    hideFlares:(hidden:boolean)=>{coronaFlaresMesh.hidden=hidden;},
    litPlacements:()=>importedScene?.litPlacements().map(e=>({name:e.name??'',position:[e.matrix[12],e.matrix[13],e.matrix[14]],forward:[e.matrix[4],e.matrix[5],e.matrix[6]]}))??[],
    placeBird:(x:number,y:number,z:number,dx=1,dz=0)=>{birds.createNumberOfBirds([x,-z,y],[x+dx*10,-(z+dz*10),y],1,'normal',false);return birds.count;},
    /** Stand CJ at a renderer-frame point. */
    /** The simulation itself, for probes that must read or wrap its physics bodies. */
    sim,
    /** Placements within a radius of the player with their visibility and LOD state. */
    placementsNear:(radius=40)=>importedScene?.placementsNear(sim.player.position.x,sim.player.position.z,radius)??[],
    glassNear:(radius=60)=>{const p=sim.player.position,out:{handle:number;model:string;position:number[];state:GlassState|null}[]=[];for(const [handle,source] of importedScene?.sources??[]){if(!source.placement)continue;const [x,y,z]=source.placement.position;if(Math.hypot(x-p.x,y+p.z)>radius)continue;const window=glassWindowAt(handle);if(window)out.push({handle,model:source.modelName,position:[x,y,z],state:glassStates.get(handle)??null});}return out;},
    glass:()=>({panes:glass.panes.length,cracked:[...glassStates.values()].filter(s=>s.hasBrokenGlass&&!s.brokenAltogether).length,broken:[...glassStates.values()].filter(s=>s.brokenAltogether).length}),
    attractorsNear:(radius=60)=>importedScene?.attractorsNear(sim.player.position.x,-sim.player.position.z,radius)??[],
    placePlayer:(x:number,y:number,z:number)=>{
      sim.placePlayerFeet(x,y,z);
      // A distant probe needs the same collision hold as a mission teleport, before the first falling step.
      if(follower?.covers(sim.player.position)===false)requestScriptTeleportTerrain();
      else fleet?.generateEvenIfClose();
      return true;
    },
    /** Stand a civilian still at a renderer-frame point. */
    placePed:(x:number,y:number,z:number,except?:number[])=>pedestrians?.debugPlace({x,y,z},0,except)??null,
    /** CPostEffects::m_bColorEnable. */
    setColourFilter:(on:boolean)=>{postEffects.colourFilterEnabled=!!on;return postEffects.colourFilterEnabled;},
    pedestrians:()=>pedestrians,scriptCars:()=>scriptCars,
    RAPIER,
    /** Kill a pedestrian where it stands through the ordinary damage path. */
    killPed:(id:number)=>{const p=pedestrians?.snapshot().people.find(p=>p.id===id);return p?pedestrians!.damageCollider(p.handle,1000,{x:0,z:1}):false;},
    /** Put the world car at a renderer-frame position at rest; `heading` turns it about the vertical (0 faces -z). */
    placeCar:(x:number,y:number,z:number,heading?:number)=>{if(!worldCar)return false;const b=worldCar.car.body;b.setTranslation({x,y,z},true);if(heading!==undefined)b.setRotation({x:0,y:Math.sin(heading/2),z:0,w:Math.cos(heading/2)},true);b.setLinvel({x:0,y:0,z:0},true);b.setAngvel({x:0,y:0,z:0},true);return true;},
    setWantedLevel:(level:number)=>{law.setLevel(level);return law.level;},
    // CCrime::ReportCrime of a crime against a new victim, with the police who see it or not as they stand.
    crime:(type:number)=>{law.crime(type,`debug-${performance.now()}`);return law.level;},
    /** Dev: the frame limiter (the menu's Display setting). */
    setFrameLimiter:(on:boolean)=>{display.frameLimiter=!!on;saveDisplaySettings(display);hud.bindDisplay(display,displayChanged);return display.frameLimiter;},
    /** Dev: the traffic, weapons and occupants. */
    traffic:()=>traffic,weapons:()=>weapons,occupants:()=>occupants,
    /** Dev: the world head-sphere centre of a car's seated driver (renderer frame), by body handle. */
    /** The centre of a traffic driver's head sphere (CheckForShootingVehicleOccupant): his drawn head node, or the seat's
     * measured head offset, lifted 0.1. Renderer axes. */
    driverHead:(handle:number)=>{const car=fleet?.carById(`handle:${handle}`);const seat=car?.seat('left');if(!car||!seat)return null;
     const head=occupants.headOf(`driver:${handle}`)??car.worldPoint({x:seat.x+SEATED_HEAD_OFFSET.x,y:seat.y+SEATED_HEAD_OFFSET.y,z:seat.z+SEATED_HEAD_OFFSET.z});
     return {x:head.x,y:head.y+.1,z:head.z};},
    /** Dev: the world effects. */
    fx:()=>worldFx,
    /** Dev: the renderer (scene, camera, three.js renderer). */
    render:()=>render,
    /** Dev: the fleet and the car entry task. */
    fleet:()=>fleet,carEntry:()=>carEntry,touchEntryVehicle:()=>touchEntry?.vehicle,
    /** Dev: the walk up to a bike the enter button chose from further off than boarding reach. */
    bikeApproach:()=>bikeApproach?{time:bikeApproach.time,best:bikeApproach.best,stall:bikeApproach.stall}:null,
    moneyDrops:()=>moneyDrops,hud:()=>hud,screenAwake:(idleMs?:number)=>{if(idleMs!==undefined)screenIdleMs=idleMs;return {held:screenAwake?.held??false,idled:screenIdled,fingers:fingersDown};},weather:()=>weather,cullZones:()=>cullZones,bikeMount:()=>bikeMount,
    /** Dev: spawn a vehicle model beside the player the way the vehicle cheats do. */
    spawnVehicle:(model:number)=>{if(!fleet)return false;void fleet.spawnCheatVehicle(model,sim.player.position,sim.player.heading);return true;},
    /** Put a fleet car (by its snapshot id, e.g. 'starter') at a renderer-frame position at rest. */
    placeFleetCar:(id:string,x:number,y:number,z:number,heading?:number)=>{const car=fleet?.carById(id);if(!car)return false;const b=car.car.body;b.setTranslation({x,y,z},true);if(heading!==undefined)b.setRotation({x:0,y:Math.sin(heading/2),z:0,w:Math.cos(heading/2)},true);b.setLinvel({x:0,y:0,z:0},true);b.setAngvel({x:0,y:0,z:0},true);return true;},
    /** A Los Santos street cop (CCopPed with its nightstick and pistol) at a point. */
    placeCop:(x:number,y:number,z:number)=>pedestrians?pedestrians.spawnOfficer('lapd1',22,{x,y,z},0).then(id=>typeof id==='number'):false,
    /** Scene graph size: objects, those updating their matrix every frame, meshes and visible meshes. */
    /** Milliseconds per scene matrix update: as the renderer runs it now, and forced through the whole tree as before. */
    benchMatrices:(n=200)=>{const t0=performance.now();for(let i=0;i<n;i++)render.scene.updateMatrixWorld();const t1=performance.now();for(let i=0;i<n;i++)render.scene.updateMatrixWorld(true);const t2=performance.now();return {current:(t1-t0)/n,forced:(t2-t1)/n};},
    /** Objects whose world matrix is recomputed every frame, by the nearest auto-updating ancestor that forces them. */
    forcedMatrices:()=>{const groups=new Map<string,number>();let forced=0,visited=0;const label=(o:any)=>{const parts=[];for(let c=o;c&&c!==render.scene&&parts.length<3;c=c.parent)parts.push(c.name||c.type);return parts.reverse().join('/');};
      let traversed=0;const pass=(o:any,force:boolean)=>{traversed++;const f=force||o.matrixAutoUpdate||o.matrixWorldNeedsUpdate;for(const c of o.children)if(c.matrixWorldAutoUpdate||f)pass(c,f);};for(const c of render.scene.children)pass(c,false);
      const walk=(o:any,by:any)=>{visited++;const cause=by??(o.matrixAutoUpdate?o:undefined);if(cause){forced++;const k=label(cause);groups.set(k,(groups.get(k)??0)+1);}for(const c of o.children)walk(c,cause);};
      for(const c of render.scene.children)walk(c,undefined);
      const children=render.scene.children.map(c=>{let size=0,auto=0;c.traverse(o=>{size++;if(o.matrixAutoUpdate)auto++;});return [c.name||c.type,size,auto,c.matrixWorldAutoUpdate] as const;}).sort((a,b)=>b[1]-a[1]).slice(0,12);
      return {visited,traversed,forced,top:[...groups].sort((a,b)=>b[1]-a[1]).slice(0,15),children};},
    sceneCounts:async()=>{let objects=0,auto=0,meshes=0,visible=0,roads=0;render.scene.traverse(o=>{objects++;if(o.matrixAutoUpdate)auto++;if((o as any).isMesh){meshes++;}});render.scene.traverseVisible(o=>{if((o as any).isMesh){visible++;if(o.renderOrder===-2)roads++;}});
      // Every render pass of one frame (scene, silhouettes, shadow filter), not just the last.
      const info=render.renderer.info;info.autoReset=false;await new Promise(r=>requestAnimationFrame(()=>{info.reset();requestAnimationFrame(r);}));info.autoReset=true;
      return {objects,auto,meshes,visible,roads,calls:info.render.calls,triangles:info.render.triangles,programs:info.programs?.length,gpuGeometries:info.memory.geometries,gpuTextures:info.memory.textures};},
    /** Meshes inside the camera frustum this frame grouped by geometry and by geometry+material: how many draws
     * repeat a geometry (instancing candidates) versus unique ones. */
    /** Meshes in the frustum by their scene-graph path (two levels below the scene): which system the draws are. */
    drawBreakdown:()=>{const frustum=new Frustum(),m=new Matrix4().multiplyMatrices(render.camera.projectionMatrix,render.camera.matrixWorldInverse);frustum.setFromProjectionMatrix(m);
      const by=new Map<string,number>();render.scene.traverseVisible(o=>{const mesh=o as any;if(!mesh.isMesh&&!mesh.isPoints&&!mesh.isLine)return;if(mesh.frustumCulled&&!frustum.intersectsObject(mesh))return;
        const path:string[]=[];for(let c=mesh.parent;c&&c!==render.scene;c=c.parent)path.unshift(c.name||c.type);const k=path.slice(0,2).join('/')||mesh.name||'(scene)';by.set(k,(by.get(k)??0)+1);});
      return [...by].sort((a,b)=>b[1]-a[1]).slice(0,20);},
    /** Meshes in the frustum and the material groups they draw (a mesh with a material array draws once a group): what
     * renderer.info's draw calls are made of. */
    groupCounts:()=>{const frustum=new Frustum(),m=new Matrix4().multiplyMatrices(render.camera.projectionMatrix,render.camera.matrixWorldInverse);frustum.setFromProjectionMatrix(m);
      let meshes=0,groups=0,hist=new Map<number,number>(),transparent=0;const bySize=new Map<number,number>(),sphere=new Sphere(),cam=render.camera as any;
      const pxPerUnit=innerHeight/2/Math.tan((cam.fov??60)*Math.PI/360);
      render.scene.traverseVisible(o=>{const mesh=o as any;if(!mesh.isMesh)return;if(mesh.frustumCulled&&!frustum.intersectsObject(mesh))return;meshes++;const n=Array.isArray(mesh.material)?Math.max(1,mesh.geometry.groups.length):1;groups+=n;hist.set(n,(hist.get(n)??0)+1);if([mesh.material].flat().some((x:any)=>x.transparent))transparent++;
        // Draws by the mesh's projected size: its bounding sphere's diameter on screen, in CSS pixels (bucket 2^k).
        if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld);
        const d=Math.max(.1,sphere.center.distanceTo(cam.position)-sphere.radius),px=2*sphere.radius/d*pxPerUnit,k=px<2?1:2**Math.min(8,Math.floor(Math.log2(px)));bySize.set(k,(bySize.get(k)??0)+n);});
      // Groups a mesh could draw together: materials alike but for their object (texture, colour, flags, program).
      let mergeable=0;render.scene.traverseVisible(o=>{const mesh=o as any;if(!mesh.isMesh||!Array.isArray(mesh.material))return;if(mesh.frustumCulled&&!frustum.intersectsObject(mesh))return;
        const keys=new Set<string>();for(const g of mesh.geometry.groups){const m=mesh.material[g.materialIndex];if(!m)continue;keys.add([m.map?.uuid,m.color?.getHexString?.(),m.opacity,m.transparent,m.alphaTest,m.side,m.customProgramCacheKey?.(),m.userData?.nativeEnv?1:0,m.userData?.uvAnim?1:0].join('|'));}
        mergeable+=Math.max(0,mesh.geometry.groups.length-keys.size);});
      return {meshes,groups,transparent,mergeable,hist:[...hist].sort((a,b)=>a[0]-b[0]),drawsBySizePx:[...bySize].sort((a,b)=>a[0]-b[0])};},
    /** What batching the world by material would leave: the visible opaque groups of the streamed windows, and the keys
     * (texture image, colour, opacity, alpha test, side, program) they share, overall and per window. */
    batchPotential:()=>{const frustum=new Frustum(),m=new Matrix4().multiplyMatrices(render.camera.projectionMatrix,render.camera.matrixWorldInverse);frustum.setFromProjectionMatrix(m);
      let groups=0,opaque=0,other=0;const keys=new Set<string>(),perWindow=new Set<string>();
      render.scene.traverseVisible(o=>{const mesh=o as any;if(!mesh.isMesh||mesh.isSkinnedMesh)return;if(mesh.frustumCulled&&!frustum.intersectsObject(mesh))return;
        let win=mesh.parent;while(win&&win.parent&&win.parent!==render.scene)win=win.parent;
        const mats=Array.isArray(mesh.material)?mesh.geometry.groups.map((g:any)=>mesh.material[g.materialIndex]):[mesh.material];
        for(const mt of mats){if(!mt)continue;groups++;if(mt.transparent||mt.userData?.uvAnim){other++;continue;}opaque++;
          const k=[mt.map?.source?.uuid??'none',mt.color?.getHexString?.(),mt.opacity,mt.alphaTest,mt.side,mt.customProgramCacheKey?.()??mt.type].join('|');keys.add(k);perWindow.add((win?.uuid??'')+'|'+k);}});
      return {groups,opaque,other,keys:keys.size,keysPerWindow:perWindow.size};},
    drawGroups:()=>{const frustum=new Frustum(),m=new Matrix4().multiplyMatrices(render.camera.projectionMatrix,render.camera.matrixWorldInverse);frustum.setFromProjectionMatrix(m);
      const byGeometry=new Map<string,number>(),byPair=new Map<string,number>();let drawn=0,skinned=0;
      render.scene.traverseVisible(o=>{const mesh=o as any;if(!mesh.isMesh)return;if(mesh.frustumCulled&&!frustum.intersectsObject(mesh))return;drawn++;if((mesh as any).isSkinnedMesh)skinned++;
        const g=mesh.geometry.uuid,mat=[mesh.material].flat().map((x:any)=>x.uuid).join('+');byGeometry.set(g,(byGeometry.get(g)??0)+1);byPair.set(g+'|'+mat,(byPair.get(g+'|'+mat)??0)+1);});
      const repeats=[...byPair.values()].filter(n=>n>1),dist=(v:number[])=>{const s=[...v].sort((a,b)=>b-a);return {groups:s.length,draws:s.reduce((a,b)=>a+b,0),top:s.slice(0,12)};};
      return {drawn,skinned,uniqueGeometries:byGeometry.size,uniquePairs:byPair.size,repeatedPairs:dist(repeats)};},
    /** CPU-side bytes held by scene geometry and textures (shared buffers counted once), for memory checks. A level
     * decoded only for its upload (nativeTexture's decodedOnUpload) counts while it is held. */
    memoryCounts:async()=>{const seen=new Set<ArrayBufferLike>();let geometry=0,textures=0,textureCount=0,compressed=0;const seenTextures=new Set<unknown>();const add=(b:ArrayBufferLike|undefined)=>{if(!b||seen.has(b))return 0;seen.add(b);return b.byteLength;};
      render.scene.traverse(o=>{const g=(o as any).geometry;if(g)for(const a of Object.values(g.attributes??{}) as any[])geometry+=add(a.array?.buffer);if(g?.index)geometry+=add(g.index.array.buffer);const ms=[(o as any).material].flat().filter(Boolean);
        const texture=(v:any)=>{if(!v?.isTexture||seenTextures.has(v))return;seenTextures.add(v);let n=0;for(const level of v.mipmaps?.length?v.mipmaps:[v.image])if(!level?.released)n+=add(level?.data?.buffer);if(n){textures+=n;textureCount++;if(v.isCompressedTexture)compressed++;}};
        for(const m of ms)for(const v of Object.values(m))texture(v);for(const u of Object.values(ms[0]?.uniforms??{}) as any[])texture(u?.value);});
      const archive=await import('./assets/staticWorldArchive').then(m=>m.openStaticWorld(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href));
      return {geometryMB:geometry/1e6,texturesMB:textures/1e6,textureCount,compressed,chunkCacheMB:archive.stats().retainedBytes/1e6};},
    /** Rigid bodies by kind, for performance checks. */
    bodyCounts:()=>{let fixed=0,dynamic=0,kinematic=0,colliders=0;sim.world.bodies.forEach(b=>{if(b.isFixed())fixed++;else if(b.isDynamic())dynamic++;else kinematic++;});sim.world.colliders.forEach(()=>{colliders++;});return {fixed,dynamic,kinematic,colliders};},
    /** A cop's CTaskComplexCarSlowBeDraggedOut on the seated player. */
    dragPlayerOut:()=>carEntry.dragOut(),
    /** Turns the player's car onto its roof where it stands. */
    flipCar:()=>{if(!worldCar)return false;const b=worldCar.car.body,t=b.translation();b.setTranslation({x:t.x,y:t.y+1.5,z:t.z},true);b.setRotation({x:0,y:0,z:1,w:0},true);b.setLinvel({x:0,y:0,z:0},true);b.setAngvel({x:0,y:0,z:0},true);return true;},
    /** CVehicle::m_HornCounter on the player's car. */
    setHorn:(counter:number)=>{if(!worldCar)return false;worldCar.horn.counter=counter;return true;},
    /** Sets the player's car rolling along its forward axis at `speed` m/s. */
    launchCar:(speed:number)=>{if(!worldCar)return false;const b=worldCar.car.body,q=b.rotation(),f=new Vector3(0,0,-1).applyQuaternion(new Quaternion(q.x,q.y,q.z,q.w));b.setLinvel({x:f.x*speed,y:0,z:f.z*speed},true);return true;},
    /** Smashed placements in the current window whose collider is enabled again (should stay 0). */
    revivedProps:()=>[...(importedScene?.sources.entries()??[])].filter(([handle,source])=>source.placement&&smashedPlacements.has(placementKey(source.modelName,source.placement.position))&&sim.world.getCollider(handle)?.parent()?.isEnabled()).length,
    carContacts:()=>{
      if(!worldCar)return null;const body=worldCar.car.body,out:{model:string|null;kind:string|null;fixed:boolean|null;handle:number}[]=[];
      for(let i=0;i<body.numColliders();i++)sim.world.contactPairsWith(body.collider(i),other=>{if(!other)return;const source=importedScene?.sources.get(other.handle);out.push({model:source?.modelName??null,kind:source?.entityKind??null,fixed:other.parent()?.isFixed()??null,handle:other.handle});});
      return out;
    },
    proceduralPixelProbe:()=>{
      const root=render.scene.getObjectByName('native-procedural-objects');if(!root)return {changed:0};
      const renderer=render.renderer,gl=renderer.getContext(),width=gl.drawingBufferWidth,height=gl.drawingBufferHeight,visible=root.visible;
      const read=()=>{renderer.render(render.scene,render.camera);const bytes=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);return bytes;};
      try{const withObjects=read();root.visible=false;const without=read();let changed=0;for(let i=0;i<withObjects.length;i+=4)if(withObjects[i]!==without[i]||withObjects[i+1]!==without[i+1]||withObjects[i+2]!==without[i+2])changed++;return {changed};}
      finally{root.visible=visible;renderer.render(render.scene,render.camera);}
    },
    /** CTheScripts as it stands this frame: what the original script has set, and where it stopped. */
    scm:()=>mission?mission.snapshot():null,
    /** The entry-exit manager, for a spec checking that the script's switches reach it. */
    entryExits:()=>entryExits,
    /** The set pieces, for a spec checking whose table it is running. */
    setPieces:()=>setPieces,
    /** The stunt jump manager, for a spec checking whose list it is running. */
    stuntJumps:()=>stuntJumps,
    /** The particle manager, for a spec checking what a script's own systems do. */
    worldFx:()=>worldFx,
    /** The views the script's own objects are drawn in. */
    scriptObjectViews:()=>scriptObjectViews,
    /** The mission itself, so a measurement can step it on its own and see what a frame of script costs. */
    missionForProfiling:()=>mission,
    sceneForProfiling:()=>{const p=sim.player.position,area=mission?.runtime.game.currentArea??0;return{paused,terrainPause,scriptAreaHold,loadingModels:!!modelLoad,controlsDisabled:playerControlsDisabled(),savedTransferInstalling,pendingFollowing:!!pendingFollowingData,pendingPrebuild:!!pendingPrebuild,area:importedScene?.area,wanted:area,interiorBounds:scriptInteriorBounds.length,nearbyInterior:scriptPointHasInterior(scriptInteriorBounds,area,{x:p.x,y:-p.z,z:p.y}),centre:interiorCentre,dirty:scriptSceneDirty,cutscene:cutscenes?.state,cutsceneReturn,cutsceneFocus,savedTransfer,interiorTransfer:!!interiorTransfer,installingScene,player:{...p}};},
    /** The installed placement graph and model-swap ledger, for terrain measurements. */
    terrainForProfiling:()=>importedScene,
    buildingSwaps:()=>buildingSwaps.snapshot(),
    /** CCutsceneMgr::SkipCutscene on a running cutscene, as the skip button does (the mission sweep's). */
    skipCutscene:()=>{if(cutscenes?.running)cutscenes.skip();},
    // The cutscene player: what is loaded, how far it has run, and the cast's skeletons (csplay's 62 frames, or the
    // gameplay body's 33 without its cutscene files).
    cutscene:()=>cutscenes&&{name:cutscenes.name,state:cutscenes.state,running:cutscenes.running,timeMs:Math.trunc(cutscenes.timerSeconds*1000),cast:cutscenes.castFrames(),effects:cutscenes.effectCounts(),hiddenObjects:cutsceneHiddenObjects,error:cutscenes.error},
    /** CTimer::m_snTimeInMilliseconds as the game frames count it. */
    gameTimeMs:()=>gameTimeMs,
    gameFrame:()=>gameFrameCounter,
    /** The car recordings streamed so far, and the last failure. */
    carRecordings:()=>carRecordings,
    /** START_PLAYBACK_RECORDED_CAR on a script car, for a spec driving one along a recording. */
    startCarPlayback:(car:number,fileNumber:number,looped=false)=>{const host=mission?.runtime.game.carRecordingHost;return host?startPlaybackRecordedCar(host,car,fileNumber,false,looped):-1;},
    /** CClothes::RebuildPlayerIfNeeded, as a restart or an entry-exit transfer runs it. */
    rebuildPlayerIfNeeded:()=>rebuildPlayerIfNeeded(),
    /** The ratios CJ's body was last built with, and its bind-pose half width. */
    playerBody:()=>({ratios:playerBody?{...playerBody.requested.ratios}:null,extent:render.nativeCharacter?.bodyExtent()??null}),
    /** One pixel of a freshly drawn frame at fractions of the drawing buffer (GL origin bottom-left): the frame
     * limiter skips presenting on most animation frames, so a read from a spec's own callback sees a cleared buffer. */
    readPixel:(xFraction:number,yFraction:number)=>{
      const renderer=render.renderer,gl=renderer.getContext(),width=gl.drawingBufferWidth,height=gl.drawingBufferHeight,pixel=new Uint8Array(4);
      renderer.render(render.scene,render.camera);gl.readPixels(Math.floor(width*xFraction),Math.floor(height*yFraction),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);return [...pixel];
    },
    /** The frame with and without the named post-effect quads: pixels changed and the mean channel gain. */
    postEffectPixelProbe:(names:string[])=>{
      const renderer=render.renderer,quads:import('three').Object3D[]=[];postEffects.group.traverse(o=>{if(names.includes(o.name))quads.push(o);});const visible=quads.map(q=>q.visible);
      const gl=renderer.getContext(),width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
      const read=()=>{renderer.render(render.scene,render.camera);const bytes=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);return bytes;};
      try{
        const withQuads=read();for(const q of quads)q.visible=false;const without=read();let changed=0,darkened=0;const gain=[0,0,0];
        for(let i=0;i<withQuads.length;i+=4){let delta=false;for(let j=0;j<3;j++){const d=withQuads[i+j]-without[i+j];gain[j]+=d;if(d!==0)delta=true;if(d<0)darkened++;}if(delta)changed++;}
        const n=width*height;return {quads:quads.length,visible:visible.some(Boolean),changed,darkened,meanGain:gain.map(g=>+(g/n).toFixed(3)),pixels:n};
      }finally{quads.forEach((q,i)=>{q.visible=visible[i];});renderer.render(render.scene,render.camera);}
    },
    /** The frame with the colour filter scaled in place against the native passes over the copied frame: how many
     * pixels differ, and by how much at most (a channel step), in one go so nothing moves between the two. */
    colourFilterPathProbe:()=>{
      const renderer=render.renderer,gl=renderer.getContext(),width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
      const read=()=>{renderer.render(render.scene,render.camera);const bytes=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);return bytes;};
      const both=postEffects.drawBothColourFilterPaths(read);if(!both)return null;
      let differ=0,max=0;for(let i=0;i<both.current.length;i+=4){let d=0;for(let j=0;j<3;j++)d=Math.max(d,Math.abs(both.current[i+j]-both.native[i+j]));if(d>0)differ++;if(d>max)max=d;}
      return {pixels:width*height,differ,max};
    },
    /** The frame with and without the colour filter quad: pixels changed and the mean channel gain. */
    colourFilterPixelProbe:()=>{
      const renderer=render.renderer,visible=postEffects.colourFilterQuads.some(q=>q.visible);
      const gl=renderer.getContext(),width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
      const read=()=>{renderer.render(render.scene,render.camera);const bytes=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);return bytes;};
      try{
        const withFilter=read(),without=postEffects.drawWithoutColourFilter(read);let changed=0,darkened=0;const gain=[0,0,0];
        for(let i=0;i<withFilter.length;i+=4){let delta=false;for(let j=0;j<3;j++){const d=withFilter[i+j]-without[i+j];gain[j]+=d;if(d!==0)delta=true;if(d<0)darkened++;}if(delta)changed++;}
        const n=width*height;return {visible,changed,darkened,meanGain:gain.map(g=>+(g/n).toFixed(3)),pixels:n};
      }finally{renderer.render(render.scene,render.camera);}
    },
    shadowPixelProbe:()=>{
      const renderer=render.renderer,mesh=render.nativeShadow.draw.mesh,visible=mesh.visible;
      const gl=renderer.getContext(),width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
      const read=()=>{renderer.render(render.scene,render.camera);const bytes=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);return bytes;};
      try{
        const withShadow=read();mesh.visible=false;const without=read();let changed=0,maxDarkening=0,brightened=0;
        for(let i=0;i<withShadow.length;i+=4){let delta=0;for(let j=0;j<3;j++){delta=Math.max(delta,without[i+j]-withShadow[i+j]);if(withShadow[i+j]>without[i+j])brightened++;}if(delta>0)changed++;maxDarkening=Math.max(maxDarkening,delta);}
        return {visible,changed,maxDarkening,brightened};
      }finally{mesh.visible=visible;renderer.render(render.scene,render.camera);}
    },
    shadowReceiverProbe: () => {
      const p=sim.player.position;
      const result=importedScene?.shadowReceivers({center:{x:p.x,y:p.y+1,z:p.z},side:{x:1,z:0},front:{x:0,z:1},depth:4});
      const hit=sim.world.castRayAndGetNormal(new RAPIER.Ray({x:p.x,y:p.y+.15,z:p.z},{x:0,y:-1,z:0}),.5,true,undefined,undefined,sim.playerCollider);
      const ground=hit&&importedScene?.sources.get(hit.collider.handle);
      return result ? {candidates:result.candidateCount,triangles:result.triangleCount,vertices:result.vertexCount,models:result.chunks.map(c=>c.modelName),ground:ground?{model:ground.modelName,kind:ground.source.kind,face:hit?.featureId,count:ground.source.kind==='mesh'?ground.source.mesh.indices.length/3:0,position:p}:null} : null;
    },
    gangWars:()=>gangWars,
    police:()=>police,driveby:()=>driveby,
    emergency:()=>emergency,
    state: () => ({ nativeScriptSprites:{ready:scriptText.spritesReady,initializationError:nativeScriptSpriteError??null,...scriptText.spriteState},nativeScriptFonts:{ready:scriptText.nativeFontsReady,...scriptText.fontState},frameLimiter:display.frameLimiter, escalators:escalators.snapshot(), volumetricClouds:volumetricClouds.snapshot(), roadsigns:roadsigns.snapshot(), colourFilter:{...postEffects.snapshot().colourFilter,extraMult:+colourFilterState.extraMult.toFixed(4)}, postEffects:postEffects.snapshot(), occlusion:{...occlusion.snapshot(),culled:importedScene?.occludedCount()??0}, shinyTexts:shinyTexts.drawn, waterCannon:{id:waterCannon.id,sections:waterCannon.sections().length,points:waterCannon.sections().map(s=>[+s.point.x.toFixed(1),+s.point.y.toFixed(1),+s.point.z.toFixed(1)]),drawn:waterCannonMesh.drawn,yaw:+cannonAim.yaw.toFixed(3),pitch:+cannonAim.pitch.toFixed(3)}, gangWars:gangWars?.snapshot()??null, headlightBeams:headlightBeams.drawn,searchlightBeams:searchlightBeamsMesh.drawn,searchlightPools:searchlightPools.drawn,tank:fleet?.occupied?.modelId===432?{yaw:+tankTurret.yaw.toFixed(3),pitch:+tankTurret.pitch.toFixed(3)}:null,carLightPools:carLightPoolsTwin.drawn+carLightPoolsSingle.drawn, jetPack:sim.jetPack?{worn:jetPackView.worn,balls:jetPackView.ballAngles(),error:jetPackView.error??null,flames:jetFlames.filter(f=>f&&!f.destroyed).length,thrustFwd:sim.jetPack.thrustFwd,strafe:+sim.jetPack.thrustStrafe.toFixed(3),angle:+sim.jetPack.thrustAngle.toFixed(3),fx:+sim.jetPack.fxKeyTime.toFixed(2),legs:[+sim.jetPack.legSwingFwd.toFixed(3),+sim.jetPack.legSwingSide.toFixed(3)]}:null, coronaFlares:{drawn:coronaFlaresMesh.drawn,sun:flareSun,world:worldFlareSprites}, coronaReflections:{drawn:coronaReflections.drawn,candidates:coronaReflectionCandidates}, setPieces:setPieces?{count:setPieces.pieces.length,generated:setPieces.lastGeneration.filter(t=>t>0).length,attempts:setPieceAttempts,error:setPieceError}:null, tags:tagManager?{total:tagManager.numTags,tagged:tagManager.numTagged,sprayed:tagManager.saved().length}:null, planeTrails:trailsMesh.drawn, bulletTraces:bulletTracesMesh.drawn/12, streaks:streaksMesh.drawn/6, money:sim.money, cheats:{times:cheats.timesCheated,active:[...cheats.active],timeScale:gameplayTimeScale}, brightLights:{vertices:brightMesh.drawn,center:brightMesh.firstCenter}, sunReflection:sunReflectionMesh.visible, markers3d:{drawn:markersMesh.drawn,arrows:markersMesh.arrowsDrawn,active:markers3d.numActiveMarkers,error:markersMesh.error??null,center:markersMesh.firstCenter,first:(m=>m?{position:[...m.position],size:m.size}:null)(markers3d.markers.find(m=>m.hasAtomic)),list:markers3d.markers.filter(m=>m.hasAtomic&&m.type>=0).map(m=>({id:m.id,type:m.type,position:m.position.map(v=>+v.toFixed(2)),size:+m.size.toFixed(2),colour:[...m.color]}))}, scriptShadows:{drawn:scriptShadows.drawn,types:scriptShadows.types},coronas:{sceneFx:sceneFx.length,pools:lightPools.drawn,firstPool:lightPools.first,count:coronas.count,drawn:worldCoronas.drawn,types:worldCoronas.drawnTypes,lit:importedScene?.litPlacements().length??0,first:worldCoronas.firstCenter}, lastBulletLine:lastBulletLine??null, birds:{count:birds.count,drawn:birdsMesh.drawnBirds,shot:birds.shot??null,positions:birds.birds.filter(b=>b.created).map(b=>[...b.position])}, duck:{x:duck.x,y:duck.y,rolling:duck.rolling}, entryExits:entryExits?{state:entryExits.state,active:entryExits.active?.enex.name??null,loading:!!interiorTransfer,stack:entryExits.stack.map(e=>e.name),count:entryExits.pool.length}:null, skidmarks:skids.snapshot(), weather:{...weather.snapshot(gameTimeMs),effects:weatherEffects.snapshot(),movingFog:movingFog.snapshot()},fx:worldFx.snapshot(),police:police?.snapshot()??null,emergency:emergency?.snapshot()??null,driveby:driveby?.snapshot()??null,pickups:pickups.snapshot(),drops:drops.snapshot(),carEntry:carEntry.snapshot(),progression:progression.snapshot(),stuntJumps:stuntJumps?.snapshot()??null,occupants:occupants.snapshot(),wanted:law.snapshot(),weapons:{...weapons.snapshot(),error:weaponView.error??null,arsenal:arsenal.open,gunSpin:+weaponView.gunSpinSpeed.toFixed(3)}, traffic:traffic?.snapshot()??null, pedestrians:pedestrians?.snapshot()??null, aircraft:fleet?.occupiedPlane?.snapshot()??null, fleet:fleet?.snapshot()??null, nativeCar:worldCar&&!worldCar.disposed?{occupied:worldCar.occupied,colours:worldCar.assets.colourIndices??null,touchingSand:worldCar.touchingSand,boggedDown:worldCar.boggedDownInSand,wheelMaterials:worldCar.wheelGround.map(g=>g?.material??null),gas:worldCar.gasPedal,health:worldCar.health,wrecked:worldCar.wrecked,upsideDown:worldCar.upsideDownCounter,doors:worldCar.doors.map((door,i)=>({angle:door.angle,ratio:door.ratio,status:worldCar!.damageState.doors[i]})),debris:worldCar.debris.count,propsSmashed:worldCar.propsSmashed,propsUprooted:worldCar.propsUprooted,tyres:[...worldCar.damageState.wheels],wheels:worldCar.car.wheelSnapshot(),position:{...worldCar.car.body.translation()},velocity:{...worldCar.car.body.linvel()},spin:{...worldCar.car.body.angvel()}}:null, breakObjects:{active:breakManager.activeCount,drawn:breakPieces.count,groups:breakManager.objects.filter(o=>o.active).map(o=>o.groups.map(g=>({z:+g.matrix[11].toFixed(2),frames:g.framesToLive,stopped:g.stoppedMoving})))},proceduralCollisionSources:[...(importedScene?.sources.values()??[])].filter(source=>source.procedural).length, nativeVegetation:importedScene?.vegetation()??null, radar:navigation?.snapshot()??null,following:follower?{...follower.snapshot(),supportOverrides,lastSupportMiss:lastSupportMiss??null,lastSwap:lastSwap??null,holds:{...terrainHolds},latencyEma:Math.round(latencyEma),leadSeconds:follower.leadSeconds}:null,objectKinds: [...(importedScene?.sources.values()??[])].map(source=>source.entityKind), imported: sim.imported, importedInstances: importedScene?.instanceCount ?? 0, importedReusedColliders:importedScene?.reusedColliderCount??0,importedReusedPlacements:importedScene?.reusedPlacementCount??0, physics:{colliders:sim.world.colliders.len(),bodies:sim.world.bodies.len()},pooledModels:importedScene?.pooledModelCount??0, retiredModels:importedScene?.retiredModelCount??0, retiredModelMB:+(importedScene?.retiredModelMB??0).toFixed(1), frameProfile:{...frameProfile,renderSections:{...render.profile}}, uvAnimators:importedScene?.uvAnimatorCount??0, modelBuild:{...modelBuildStats}, subsystemFaults:[...subsystemFaults].map(([message,count])=>({message,count})), visibleImportedInstances: importedScene?.visibleInstanceCount ?? 0, visibleImportedModels: importedScene?.visibleModels() ?? [], paused, terrainHold:terrainPause, nativeShadow: render.nativeShadow.snapshot(), nativeContactLighting: render.contactLighting ?? null, nativeCharacter: render.nativeCharacter?.snapshot() ?? null, deathRemaining: sim.deathRemaining, knockdown: sim.knockdown, stuckUnderCar:playerStuckUnderCar, playerCarHits:{...playerCarHits,push:{...sim.collisionPush},stuck:sim.playerStuck}, gameLogicState: gameLogic.state, fadeAlpha: cameraFade.value, restartPoints: {hospitals:nativeRestart.hospitals.length,police:nativeRestart.police.length}, player: { ...sim.player, position: { ...sim.player.position } },moneyDrops:moneyDrops.snapshot(),climb:sim.climb?{clip:sim.climb.anim?.clip??null,time:sim.climb.anim?.time??0,blend:sim.climb.anim?.blend??0,heightForAnim:sim.climb.heightForAnim,heightForPos:sim.climb.heightForPos,hold:{...sim.climb.hold}}:null,climbReady:!!sim.climbDurations,
      camera: { mode: render.distanceMode, distance: render.followDistance, far: render.camera.far, fog: render.scene.fog?.toJSON(), yaw: render.yaw, viewYaw: render.viewYaw, pitch: render.viewPitch, glance: render.glance, position: render.camera.position.toArray(), firstPerson: render.firstPerson??null, fov: render.fov, verticalFov: render.camera.fov, near: render.camera.near },
      movementSurfaceDefinitions:surfaceSprint?.size??0,surfaceSprintBlocked,
      audio: {...sound.state(),surfaceDefinitions:surfaceAudio?.byId.size??0,ambience:{track:ambience.trackId,status:ambience.status,volume:+ambience.volume.toFixed(2),zones:mission?.runtime.game.audioZones.activeIds??[]}}, timeMinutes: sim.timeMinutes, lighting: { area: render.lighting.area, sunMultiplier: render.lighting.sunLightMultiplier, night: render.lighting.night, imported: localLighting.name, weather: localLighting.weather, extraColour:{...localLighting.extraColour}, regionalModifiers:localLighting.modifierCount, native: localLighting.sample(sim.timeMinutes,render.camera.position) },
      tick: clock.tick, memory: { ...render.renderer.info.memory }, draws: render.renderer.info.render.calls, triangles: render.renderer.info.render.triangles }),
  } });
  /** CPlayerPedData::m_nPadUpPressedInMilliseconds and m_nPadDownPressedInMilliseconds: how long GROUP_CONTROL_FWD (G)
   * and GROUP_CONTROL_BWD (H) have been held toward a disband (stepGroupButtonHold). */
  const groupButtonHeldMs={forward:0,back:0};
  /** weapon.dat UNARMED's target range, for a target with no weapon row. */
  const GROUP_RECRUIT_MELEE_RANGE=10;
  /** When the scripts last read each pad button (scriptButtons). */
  const scriptReads=new ScriptButtonReads();
  let shoppingTotal=0;
  /** Who the group buttons are aimed at: with PED_LOCK_TARGET held, a gun's crosshair names the ped; otherwise the
   * nearest ahead within the weapon's target range. Without it, nobody (the buttons command the group). */
  /** Who Y and N speak to: with PED_LOCK_TARGET held, the crosshair's ped or the nearest ahead within the weapon's
   * range; without it, the nearest ahead within a few steps. */
  const talkTarget=()=>{const info=weapons.inventory.info(),crosshair=['bullet','shotgun','rocket'].includes(weapons.inventory.weapon.kind);
   return input.down('MouseAim')?{handle:crosshair?weapons.lock?.handle??undefined:undefined,range:info?.targetRange??GROUP_RECRUIT_MELEE_RANGE}:{range:CONVERSE_RANGE};};
  const groupTarget=()=>{const info=weapons.inventory.info(),crosshair=['bullet','shotgun','rocket'].includes(weapons.inventory.weapon.kind);
   return input.down('MouseAim')?{handle:crosshair?weapons.lock?.handle??-1:undefined,range:info?.targetRange??GROUP_RECRUIT_MELEE_RANGE}:undefined;};
  /** How near a ped must be to hear CJ's Y or N without the aim button (authored). */
  const CONVERSE_RANGE=4;
  /** The frames drawn as the game is first held, and after anything that may change what is behind the menu. */
  const HELD_REDRAWS=3,HELD_REDRAW_MS=2000;let heldRedraws=HELD_REDRAWS,heldDrawnAt=-Infinity;
  const redrawHeld=()=>{heldRedraws=HELD_REDRAWS;};
  const heldDrawDue=(now:number)=>heldRedraws>0||now-heldDrawnAt>=HELD_REDRAW_MS;
  for(const type of ['pointerdown','keydown','input','change','resize'] as const)window.addEventListener(type,redrawHeld,{capture:true,passive:true});
  canvas.addEventListener('webglcontextrestored',redrawHeld);
  // Sample the player, current script help and scene eligibility together.
  // Scripts can enter or release a scene on the same tick that changes the HUD.
  function syncPlayerControls(){
    // The on-foot key hints (jump, crouch, enter car) do not apply in a vehicle.
    const inVehicle=remoteMode()||!!(worldCar?.occupied||fleet?.occupied||fleet?.occupiedPlane||fleet?.occupiedBoat||fleet?.occupiedBike||playerPassenger);
    hud.element.classList.toggle('in-vehicle',inVehicle);
    if(!touch)return;
    const asked=hud.shownPrompts().flatMap(controlsNamedIn);
    // Keep the captured Action button until release if FUDHLP3 expires mid-hold.
    if(!inVehicle&&input.down('Tab')&&!playerControlsDisabled())asked.push('PED_ANSWER_PHONE');
    const ride=inVehicle?playerRide():undefined;
    // A cutscene, or a scripted scene the widescreen bars frame (the intro's ride, a mission's opening), leaves the
    // player nothing to drive or walk: the controls give way, to Skip while it can be skipped (a cutscene, or a script
    // with SKIP_CUTSCENE_START's label set). The script holding the player (SET_PLAYER_CONTROL off) does not clear
    // them: a gym's machine, a dance or a shop reads the pad's buttons itself while it holds him ("Press SPRINT
    // rapidly to begin to pedal"). Held, he cannot lean out for a drive-by, though.
    const game=mission?.runtime.game,scene=!!game&&(game.cutscene.running||game.widescreenOn),held=scene||playerControlsDisabled();
    // Wasted or busted, nothing CJ could do answers until he is back on his feet: the controls give way, as in a scene,
    // to the screen's own message and its fade.
    const out=playerOutOfAction();
    // A side-mission vehicle (a taxi, an ambulance, a police car...) puts up Mission, the port's mission start and cancel.
    if(!playerPassenger){
     let model=ride?.modelId;
     if(model===undefined&&fleet)for(const train of fleet.trains)if(train.occupied){model=train.modelId;break;}
     if(model!==undefined&&SIDE_MISSION_VEHICLES.has(model))asked.push('TOGGLE_SUBMISSIONS');
    }
    const read=scriptReads.update(button=>game?.pads.reads(0,button)??0,performance.now());
    // A read-only store preview stops polling during the purchase animation.
    // Do not offer a Back tap that the script will ignore during that gap.
    const spent=game?.stats.get(STAT_TOTAL_SHOPPING_BUDGET)??0;
    if(spent>shoppingTotal)scriptReads.purchased(read);
    shoppingTotal=spent;
    const menus=game?.menus;
    const currentMenu=menus?.inUse[menus.currentMenuInUse]?menus.menus[menus.currentMenuInUse]:undefined;
    const menuActions=touchMenuActions(currentMenu,read,playerControlsDisabled());
    asked.push(...menuActions);
    // PU_CF1 is a one-time tip. The exchange still accepts Tab after the text
    // fades and on a later visit to the same weapon.
    if(!inVehicle&&!held&&!carEntry.active&&!menuActions.length&&!weapons.aiming&&pickups.playerOnWeaponPickup>0)
     asked.push('PED_ANSWER_PHONE');
    // On foot, the group's buttons as the port's widgets show them: Recruit while targeting a Families member who would
    // join, else Follow and Stay while a crew listens (the help text names them only the first time).
    if(!inVehicle&&!held&&!carEntry.active&&pedestrians&&!mission?.runtime.game.playerInfo.groupStuffDisabled){
     const offer=pedestrians.groupOffer(groupTarget());
     if(offer.recruit)asked.push('GANG_RECRUIT');else if(offer.crew){
      if(mission?.playerGroup.acceptsOrder(true)!==false)asked.push('GROUP_CONTROL_FWD');
      if(mission?.playerGroup.acceptsOrder(false)!==false)asked.push('GROUP_CONTROL_BWD');
     }
    }
    // Yes and No (the port's REPLY_YES and _NO, "Positive talk" and "Negative talk"): a script's conversation waiting
    // for an answer, or, on foot with Aim held, someone CJ could talk to.
    if(!inVehicle&&!carEntry.active&&!playerControlsDisabled()&&(mission?.runtime.game.conversations.waitingForInput||!held&&input.down('MouseAim')&&!!pedestrians?.canTalk(talkTarget())))
     asked.push('CONVERSATION_YES','CONVERSATION_NO');
    // A script waiting on a pad button the controls show only on call puts its button up while it reads it, though the
    // help names it only the first time (scriptButtons): the phone's Action for a call or camera.scm's picture, Enter at
    // a machine or a blackjack table, the arrows for a gym machine's level or the roulette chip, Look back for a hoop.
    if(!carEntry.active)asked.push(...touchActionsForReads(read,{inVehicle,menu:menuActions.length>0,asked,held:playerControlsDisabled()}));
    // A plane with retracting gear puts up Gear in the air, and the Hydra VTOL.
    {const plane=fleet?.controlledPlane;if(plane?.retractableGear&&!plane.grounded)asked.push('AIRCRAFT_GEAR');if(plane?.modelId===520)asked.push('AIRCRAFT_VTOL');}
    // Flying, the look keys are the rudder the Yaw buttons already are, and help names them so. In a road vehicle with a
    // drive-by to fire (the driver's SMG, or a passenger's seat), looking out of either side comes up.
    {const flying=!!fleet?.controlledPlane,inv=weapons.inventory;
     if(flying){for(let i=asked.length-1;i>=0;i--)if(asked[i]==='VEHICLE_LOOKLEFT'||asked[i]==='VEHICLE_LOOKRIGHT')asked.splice(i,1);}
     else if(inVehicle&&!held&&mission?.runtime.game.playerInfo.canDoDriveBy!==false&&(playerPassenger||inv.inSlot(inv.slotOf(28))!==undefined))asked.push('VEHICLE_LOOKLEFT','VEHICLE_LOOKRIGHT');
    }
    touch.setVisible(!paused&&!loadingCheckpoint()&&!navigation?.open&&!arsenal.open&&!(gamepad.lastUsed>lastTouchAt));
    const activity=!out&&!scene&&inVehicle&&worldCar?.hydraulics
     ?mission?.runtime.hasNamedThread('LOWGAME')?'lowrider':held&&game?.help.message==='S6_37'?'wager':undefined
     :undefined;
    touch.setPassenger(!!playerPassenger);touch.setPrompts(out?[]:asked,activity);
    if(fleet)fleet.trafficScale=touchPopulation();
    const skippable=!!game&&(game.cutscene.running||game.widescreenOn&&mission!.runtime.offersSceneSkip)
     &&!iosCutsceneSkipBlocked(mission!.runtime.headName);
    touch.setMode(scene||out?'cutscene':fleet?.controlledPlane?'aircraft':inVehicle?'vehicle':render.firstPerson?'scope':sim.player.swimming?'swim':'foot');
    // Keep the selected vehicle's art through the approach. Resume the
    // on-foot search immediately on cancellation or dismount. A scripted
    // Enter prompt can force the button on but must not freeze its icon.
    const approaching=carEntry.active?carEntry.car:bikeApproach?.bike??(bikeMount.active?bikeMount.bike:fleet?.entryPlane);
    // CELLFON owns Enter while CJ is talking, even when he walks next to a car.
    const onCall=!!phones.get('player')?.onCall;
    if(onCall||inVehicle||approaching||sim.jetPack||scene||out||sim.player.swimming||sim.climbing){
     touchCarry=undefined;touchEntry=undefined;nextEntrySearchMs=0;
    }else if(gameTimeMs>=nextEntrySearchMs||touchEntry?.vehicle.disposed){
     touchCarry=mission?.playerCarryAction();
     touchEntry=touchCarry?undefined:entryTarget();
     nextEntrySearchMs=gameTimeMs+125;
    }
    const target=ride??approaching??touchEntry?.vehicle;
    const touchEnterNear=asked.includes('VEHICLE_ENTER_EXIT')||!onCall&&(!!touchCarry||inVehicle||!!sim.jetPack||!!target);
    if(onCall)touch.setEnterArt('hud_Cellphone','End call');
    else if(touchEnterNear){
     touch.setEnterArt(enterWidgetArt(target&&{type:fleet?.vehicleIdeType(target.modelId),modelId:target.modelId,
      hydraulics:'hydraulics' in target&&!!target.hydraulics},!inVehicle&&!sim.jetPack,!!sim.jetPack),
      target&&!sim.jetPack?theText?.get(target.assets.vehicle.gameName)||target.name:undefined,touchCarry);
    }
    // The Fire button is the attack widget, whose art goes by the weapon in hand (attackWidgetArt), not the HUD's icon.
    touch.setCrouched(sim.player.crouched);
    touch.setAttackArt(attackWidgetArt(weapons.inventory.selected));
    // Radio, while the vehicle has a radio to tune (a bicycle has none, CAERadioTrackManager's RADIO_DISABLED).
    const loader=worldCar?.occupied?({530:'Lift',486:'Blade',443:'Ramp',406:'Tipper',524:'Drum',544:'Ladder'} as Record<number,string>)[worldCar.modelId]:undefined;touch.setCarGunLabel(loader??'Hydraulics');
    touch.setOffered([...touchEnterNear?['enter']:[],...worldCar?.occupied&&worldCar.car.nitro.installed?['nitro']:[],...worldCar?.occupied&&(worldCar.hydraulics||loader)?['hydraulics']:[],...offersBunnyHop()?['hop']:[],...radioModel!==undefined?['radio']:[],...skippable?['skip']:[]]);
  }
  function missionCanStep(){
    return !paused&&!streamingPaused()&&!interiorTransfer&&!scriptAreaHold&&!savedTransfer&&!savedTransferInstalling&&!checkpointBuildings&&!navigation?.open&&!arsenal.open;
  }
  // Run after the physics tick that completes each 30 Hz gameplay frame.
  /** After the script tick, run each world system against this frame's
   * player position and time. Replaying old frame numbers at the end of
   * a redraw loses intermediate positions and duplicates deadlines. */
  function stepWorldFrame(){
    const started=performance.now();
    const frame=gameFrameCounter,now=gameTimeMs;
    guard('traffic.update',()=>traffic?.update(now));
    guard('police.update',()=>police?.update(now));
    guard('driveby.update',()=>driveby?.update(now));
    // CAutomobile::ProcessControl excludes STATUS_FORCED_STOP before an AI law-enforcement car scans for an alarm.
    guard('scanForCrimes',()=>{
     const own=playerRide();
     if(!fleet||!isScriptCar(own)||own.disposed||own.wrecked||own.alarm<=0||!own.body.isValid())return;
     const p=own.body.translation();
     for(const car of fleet.cars){
      if(!car.lawEnforcer||car.disposed||car.wrecked||car.controlled||car.abandoned||car.scriptArrestedDriver||!car.body.isValid())continue;
      const c=car.body.translation();if((c.x-p.x)**2+(c.y-p.y)**2+(c.z-p.z)**2<400){law.setLevelNoDrop(1);break;}
     }
    });
    guard('fleet.populationZone',()=>{
      fleet?.updatePopulationZone();
      const zones=mission?.runtime.game.zones;
      updateDealerStrengths(zones?.loaded?zones.all:worldZones?.population,!!worldZones?.map.length,gangWars?.active===true,now,previousGameTimeMs);
    });
    guard('pedestrians.update',()=>pedestrians?.update(now,1));
    // CGameLogic::Update derives total respect before CGangWars' periodic territory refresh.
    const game=mission?.runtime.game;
    game?.stats.updateRespect(game.money,gangWars?.territoryUnderControlPercentage??0,tagManager?.percentageTagged()??0,cheats.isActive('maxRespect'));
    checkForbiddenTerritory(frame);
    if((frame&255)===56&&!game?.playerInfo.cutsceneProcessing&&!cutscenes?.running)gangWars?.updateTerritoryUnderControlPercentage();
    guard('fleet.update',()=>{
      const cutscene=!!(game?.playerInfo.cutsceneProcessing||game?.cutscene.running||cutscenes?.running);
      fleet?.tickFrame(frame,now,playerPassenger?.car,cutscene);
    });
    const c=render.camera.position,p=sim.player.position;
    // CWaterLevel::PreRenderWater finds the nearest water every 32nd frame in outside areas.
    const {nearest,textureMotion}=render.lighting.water,area=render.lighting.area;
    if(nearest&&(area===0||area===5)){
      if(frame%32===29||cameraWaterFrame<0){cameraWater=nearest.find(c.x,-c.z,textureMotion.desired);cameraWaterFrame=frame;}
      textureMotion.step(50/30);
    }
    if(game){
      // CAEAmbienceTrackManager::Service fades by one step per game frame.
      const riots=laRiotsActiveHere({x:p.x,y:-p.z,z:p.y},CHEATS.isActive('riot'),laRiots);
      ambience.service({zone:game.audioZones.firstActive,camera:[c.x,-c.z,c.y],sandstorm:weatherStarted?weather.sandstorm:0,
        outside:area===0,noRain:cullZones.camNoRain||cullZones.playerNoRain,underwaterness:weather.underwaterness,water:cameraWater,riots,radio:sound.nativeEngine,
        held:paused||game.cutsceneTrack.active,trackHold:game.cutsceneTrack.active||game.widescreenOn||performance.now()<=ambienceHeldUntil,nowMs:now});
      const checkpoints=game.checkpoints.markers;
      checkpoints.player=checkpointPlayer;
      checkpoints.update();
    }
    cullZones.update(frame,[c.x,-c.z,c.y],[p.x,-p.z,p.y],!!game?.militaryZonesDisabled,()=>{if(sim.player.health>0)law.setLevelNoDrop(5);});
    cullAirResistance.multiplier=cullZones.extraAirResistance?VEHICLE_AIR_RESISTANCE_MULT:1;
    frameProfile.population+=performance.now()-started;
  }

  // Catch-up frames see their own world state. A redraw alone cannot wake WAIT 0.
  function stepMissionFrame(){
    const frameSounds=quietSounds;quietSounds=[];
    for(const event of frameSounds)pedestrians?.hearSoundQuiet(event);
    const skipPressed=input.consume('SceneSkip');
    cutsceneSkipNow=false;
    if(mission&&missionCanStep()){
      mission.runtime.game.showSubtitles=display.subtitles;
      const driving=mission.playerControl!==false&&!!(worldCar?.occupied||fleet?.occupiedPlane||fleet?.occupiedBoat||fleet?.occupiedBike);
      const cycling=driving&&!!fleet?.occupiedBike&&!fleet.occupiedBike.motorbike;
      updateScriptPad(mission.runtime.game.pads,input,driving?'driving':render.firstPerson?'firstPerson':'thirdPerson',cycling,lookInverted(),padsAfterPause);
      padsAfterPause=false;
      // CPed's footsteps for the player: the CEventSoundQuiet his last frame's move made, which the script reads before
      // CWorld::Process flushes the global group (GUNS1's noise bar). Walking and standing make none.
      {const level=sim.player.grounded?playerFootstepSoundLevel(sim.footMove==='sprint'?'sprint':sim.footMove==='run'?'run':sim.player.moveBlend>0?'walk':'still',sim.player.moveBlend):0,p=sim.player.position;
       if(level>0){
        const event={source:'player',level,position:{x:p.x,y:-p.z,z:p.y+1}};
        frameSounds.push(event);pedestrians?.hearSoundQuiet(event);
       }
       mission.soundEvents=frameSounds;}
      // The script's FORCE_WEATHER, FORCE_WEATHER_NOW and RELEASE_WEATHER reach the one CWeather, as the cheats' do.
      mission.runtime.game.weatherHost??={forceWeather:w=>weather.forceWeather(w),forceWeatherNow:w=>weather.forceWeatherNow(w),releaseWeather:()=>weather.releaseWeather()};
      const clock=mission.runtime.game.clock;if(clock.follow(sim.timeMinutes,sim.weekDay))mission.runtime.game.stats.increment(STAT_DAYS_PASSED_IN_GAME,1);
      const set=[clock.hours,clock.minutes,clock.seconds,clock.currentDay];
      cutsceneSkipNow=skipPressed&&!iosCutsceneSkipBlocked(mission.runtime.headName);
      // iOS CGame::Process: cprace and heist4 force the car density while the player is on a mission.
      {const forced=iosCarDensity.update(mission.runtime.playerOnAMission(),mission.runtime.headName);if(forced!==undefined)mission.runtime.game.carDensityMultiplier=forced;}
      // iOS CPad::Update: barb pins the car camera zoom (GET_PLAYER_IN_CAR_CAMERA_MODE reads it back).
      {const zoom=iosForcedCarZoom(mission.runtime.headName);if(zoom!==undefined)mission.runtime.game.camera.carZoom=zoom;}
      // iOS CPad::Update: the Mountain Bike left near the Chiliad summit once mtbiker no longer heads the list.
      if(iosMtbikerBike.update(mission.runtime.headName)&&fleet){const b=IOS_MTBIKER_BIKE;void fleet.spawnScriptVehicle(b.model,{x:b.position.x,y:b.position.z,z:-b.position.y},b.heading).catch(()=>undefined);}
      // CTheScripts::Process reads CTimer's game clock: WAITs, TIMERA/B and the onscreen timers stop while the world is
      // held (a streaming hold included) and run slower under the stunt jump's or a cheat's time scale.
      const scriptStepMs=GAME_FRAME_MS;
      // CCutsceneMgr::Update before CTheScripts::Process: the cast, the text and the camera move on (the camera's clock
      // in 50ths of a second), the track the load preloaded starts with the cast, and the skip button ends a cutscene
      // on its spline.
      if(cutscenes&&cutscenes.state==='loaded'&&cutsceneSceneReady()){
       const g=mission.runtime.game,wasRunning=cutscenes.running,m=mission;
       cutscenes.update(scriptStepMs/1000,scriptStepMs/20,(key,ms)=>{if(g.showSubtitles)g.messages.addMessageJump(key,ms,1,true,gameTimeExact);},ms=>m.fadeCamera(ms,0,gameTimeExact));
       if(!wasRunning&&cutscenes.running&&cutscenes.track>=0)g.cutsceneTrack.play();
       // START_CUTSCENE already offers Skip before the first camera
       // update. A press in that interval belongs to this scene.
       if(cutscenes.running&&cutsceneSkipNow)cutscenes.skip();
      }
      // CEventVehicleDied affects living occupants before the scripts read their health.
      for(const rider of scriptRiders){
        if(respondToVehicleDeath(rider))rider.seatedDeathAt=gameTimeMs;
        if(rider.deathExit)stepScriptRiderDeath(rider,rider.deathExit);
      }
      if(!scriptAreaHold&&!savedTransfer&&!savedTransferInstalling){
        importedScene?.updateInteriorGroups(mission.runtime.game.currentArea,render.camera.position,sim.player.position,!!(worldCar?.occupied||fleet?.occupied));
        const door=entryExits?.enteredBy;
        const burglaryHouse=!!(door&&door.flags&ENEX.BURGLARY_ACCESS&&(door.link??door).area===mission.runtime.game.currentArea);
        mission.updateInteriorFurnishings(importedScene?.activeInteriorRooms(),burglaryHouse);
      }
      resumeModelLoad=false;
      mission.step(gameTimeExact,scriptStepMs);
      streamMissionCollision(mission);
      playerTasks.releaseFinishedAnimation(render.nativeCharacter);
      const watchOpening=!startupStatsBound||openingHoldAt!==undefined||checkpoint&&!introSkipped;
      const openingActive=watchOpening&&mission.runtime.hasNamedThread('INTRO',true);
      const startupScriptsEnded=!startupStatsBound&&!mission.stopped&&mission.runtime.headName===undefined;
      if(!startupStatsBound&&(mission.stopped||openingActive||startupScriptsEnded)){
        restoreSavedMapVisibility();
        if(checkpoint?.location.shopping)restoreShoppingCheckpoint(mission.runtime.game,checkpoint.location.shopping);
        progression.bindBodyStats(mission.runtime.game.stats);progression.bindDrivingStats(mission.runtime.game.stats);progression.bindCyclingStats(mission.runtime.game.stats);progression.bindBikeStats(mission.runtime.game.stats);progression.bindCityUnlocked(mission.runtime.game.stats);startupStatsBound=true;rebuildPlayerIfNeeded();
        progression.bindScriptProgress(mission.runtime);
        progression.bindHistoryStats(mission.runtime.game.stats);
        restorePropertyProgress(mission);
        if(progression.bindScriptAssetRevenue(mission.runtime)){
          pickups.useScriptRevenueOnly();
          for(const p of mission.runtime.game.pickups.protectionPickups()){
            pickups.patchGenerated(`script:${p.handle}`,{revenueLimit:p.price,revenueRate:p.moneyPerDay});
          }
        }
        progression.bindFlightSchool(mission.runtime,flightSchoolLayout);
        if(openingActive&&!mission.stopped)navigation?.setScriptBlips([]);
        if(startupScriptsEnded){
          storyStartupMessage='The story stopped before the opening. Free roam is available.';
          if(!loadingCheckpoint())hud.message(storyStartupMessage,10000);
        }
      }
      // CPlayerInfo::Process reads the stat after scripts run and the saved training stats have been bound.
      const game=mission.runtime.game;
      game.playerInfo.updateMaxHealth(game.stats.get(STAT_MAX_HEALTH));
      // Update menu edges and expire messages once, after the script has
      // consumed the previous selection. The HUD only draws the result.
      game.messages.process(gameTimeMs);
      game.menus.onSound??=which=>{sound.frontend(which==='select'?1:which==='back'?2:3);};
      game.menus.process(game.pads.pads[0],false,!!game.messages.big[0][0]);
      // A failed mission can return control while MAIN and the rest of the world keep running.
      if(!mission.stopped&&mission.interruptedMission&&scriptStopReported!==mission.interruptedMission){
        scriptStopReported=mission.interruptedMission;
        console.warn('Mission interrupted',mission.interruptedMission);
        hud.message('Mission interrupted by a script error. You can keep exploring.',10000);
      }
      if(mission.stopped&&scriptStopReported!==mission.stopped){scriptStopReported=mission.stopped;console.error('The mission script stopped',mission.stopped);
        hud.message(`The story script stopped (${mission.stopped.command}${mission.stopped.offset>=0?` at ${mission.stopped.offset}`:''}); free roam continues. Reloading the page starts it again.`,10000);}
      // Loading a game the player saved does not play the new game's opening again: once INITIAL has set the world up
      // and MAIN launches INTRO, the story mission is ended. The checkpoint owns placement and the fade.
      // The opening black is INTRO's from its first frame; a script that stops first, or never gets to INTRO, fades in.
      if(openingHoldAt!==undefined&&(openingActive||startupScriptsEnded||mission.stopped||performance.now()-openingHoldAt>45000)){
        if(!openingActive)cameraFade.fade(1000,1,gameTimeMs);
        openingHoldAt=undefined;
      }
      if(!introSkipped&&checkpoint&&openingActive){
        introSkipped=true;const runtime=mission.runtime;
        for(const slot of runtime.active)if(slot.thread.base>0)runtime.terminateAllWithName(slot.thread.name);
        runtime.game.alreadyRunningAMissionScript=false;runtime.game.displayAreaName=true;
        // The mission's own end clears the global DECLARE_MISSION_FLAG names; ended from here, it is cleared by hand, as
        // a saved game holds it clear: left set, every trigger that asks whether CJ is on a mission (the story's
        // markers, the gyms, the shops, the camera's group photo) heard yes for the rest of the session.
        if(runtime.game.onAMissionFlag)new DataView(runtime.scriptSpace.buffer,runtime.scriptSpace.byteOffset,runtime.scriptSpace.byteLength).setUint32(runtime.game.onAMissionFlag,0,true);
        if(checkpoint.location.intro){
          try{
            const saved=checkpoint.location.intro;
            restoreIntroCheckpoint(runtime,saved,gameTimeMs);
            if(gangWars&&saved.territory){
              gangWars.updateTerritoryUnderControlPercentage();
              if(saved.territory.nextAttackMs!==undefined)gangWars.timeTillNextAttack=saved.territory.nextAttackMs;
            }
          }
          catch(error){
            console.error('Could not restore the story checkpoint',error);
            storyStartupMessage='Your save location loaded, but the story checkpoint could not be restored.';
          }
        }
      }
      if(clock.hours!==set[0]||clock.minutes!==set[1]||clock.seconds!==set[2]||clock.currentDay!==set[3]){sim.timeMinutes=clock.hours*60+clock.minutes+clock.seconds/60;sim.weekDay=clock.currentDay;}
      // CCarCtrl::GenerateRandomCars reaches the train manager once per gameplay frame, after scripts and world processing.
      if(fleet&&render.lighting.area===0&&!cutscenes?.running&&!mission.runtime.game.cutscene.running&&!gangWars?.dontCreateCivilians()){
       const camera=render.camera.position;
       fleet.stepAmbientTrains(Math.floor((gameFrameCounter-1)*GAME_FRAME_MS),gameTimeMs,nativePlayerOrRidePosition(),[camera.x,-camera.z,camera.y],weather.region,
        mission.runtime.game.disableRandomTrains,cityUnlocked(),p=>cullZones.tunnelAttributesAt(p));
      }
    }
    // Publish script pickup edits before the next world step can collect them. A script can replace a handle
    // without changing the count. The IDE supplies the model and texture dictionary for each new handle.
    if(mission&&scriptPickupModels){
     if(!scriptSaveDiscs&&mission.runtime.hasNamedThread('PSAVE1')){
      scriptSaveDiscs=true;pickups.useScriptSavesOnly();
     }
     const revision=mission.scriptPickupRevision();
     if(revision!==scriptPickupRevision){
      if(scriptPickupRevision===undefined){
       // Saved location IDs are stable across script restarts. Rebuild the matching stat
       // counters once, before the next collection or MAIN's completion check.
       const {stats}=mission.runtime.game,counts=pickups.counts(),{totals}=pickups;
       for(const [kind,collected,total] of [
        ['snapshot',PICKUP_STAT.snapshotsTaken,PICKUP_STAT.totalSnapshots],
        ['horseshoe',PICKUP_STAT.horseshoesCollected,PICKUP_STAT.totalHorseshoes],
        ['oyster',PICKUP_STAT.oystersCollected,PICKUP_STAT.totalOysters],
       ] as const){
        if(!totals[kind])continue;
        stats.set(collected,counts[kind]);stats.set(total,totals[kind]);
       }
       if(totals.horseshoe)stats.set(PICKUP_STAT.luck,1000*counts.horseshoe/totals.horseshoe);
      }
      const wanted=mission.scriptPickups(),live=new Set(wanted.map(p=>p.handle));
      for(const [handle,id] of scriptPickupIds)if(!live.has(handle)){pickups.removeGenerated(id);scriptPickupIds.delete(handle);}
      for(const pickup of wanted){
       if(scriptPickupIds.has(pickup.handle))continue;
       if(pickup.type===PICKUP_TYPE.propertyForSale){
        const key=propertyKey(pickup.position[0],pickup.position[1]);
        const offer=propertyAccess.find(property=>property.key===key)?.offer;
        if(offer&&!progression.propertyOffers.has(key)&&!progression.ownedProperties.has(key)){
         const space=mission.runtime.scriptSpace;
         const stage=offer.progressGlobal===undefined?0:new DataView(space.buffer,space.byteOffset,space.byteLength).getInt32(offer.progressGlobal,true);
         progression.propertyOffers.set(key,stage);
        }
       }
       const association=typeof pickup.model==='number'?scriptPickupModels.byId.get(pickup.model):scriptPickupModels.byName.get(pickup.model.toLowerCase());
       if(!association)continue;
       const id=`script:${pickup.handle}`;
       const generated=pickups.generate({id,command:'CREATE_PICKUP',section:'script',offset:0,modelId:association.id,
        model:association.model,dictionary:association.dictionary,type:pickup.type,category:pickupCategory(association),
        ammo:pickup.ammo,position:pickup.position,
        ...(pickup.type===PICKUP_TYPE.assetRevenue?{revenueLimit:pickup.price,revenueRate:pickup.moneyPerDay}:{price:pickup.price}),text:pickup.text},Number.POSITIVE_INFINITY);
       if(generated===false)mission.runtime.game.pickups.restoreCollected(pickup.handle);
       else scriptPickupIds.set(pickup.handle,id);
      }
      scriptPickupRevision=revision;
     }
    }
    input.finishScriptFrame();
  }
  function animate(now: number) {
    if (!alive) return;
    frame = requestAnimationFrame(animate);
    // Frame pacing: the limiter's 30 a second in play, 10 a second under the menu, or every display frame when off.
    // A skipped frame leaves `last` alone so the simulation clock still receives the whole interval.
    // The pause menu, the full map and the arsenal all hold the game: the world behind them draws at the menu's rate.
    if(!frameDue(pacer,now,paused||navigation?.open||arsenal.open||modelLoad?MENU_FPS:display.frameLimiter?FRAME_LIMITER_FPS:undefined))return;
    updateSceneDialog();
    requestedCollision.update(importedScene,localObjectDefs??resolvedObjectDefs);
    const frameStartGameTimeMs=gameTimeMs,frameStartTick=clock.tick;
    const frameBaseline=last;
    let dt=Math.max(0,Math.min((now-frameBaseline)/1000,0.1));
    {const vehicle=remoteMode()||!!(worldCar?.occupied||fleet?.occupied||fleet?.occupiedBike||fleet?.occupiedBoat||fleet?.occupiedPlane||playerPassenger);
     const pad=gamepad.poll(dt,sceneDialog.open||paused||navigation?.open||arsenal.open?'menu':fleet?.controlledPlane?'aircraft':vehicle?'vehicle':render.firstPerson?'scope':'foot',now);
     const padNames=gamepad.lastUsed>Math.max(lastTouchAt,lastKeyAt)?gamepad.family:undefined,flying=!!fleet?.controlledPlane,jetpack=!!sim.jetPack;
     // A keyboard played on a touch screen: the help names its keys, a help up reads again with them, and the buttons step aside.
     // A phone left untouched mid-game lets its screen go dark on its own time, and a touch keeps it on again.
     if(screenAwake&&started&&!paused){const scene=!!mission&&(mission.runtime.game.cutscene.running||mission.runtime.game.widescreenOn);
      const idle=screenIdle({fingers:fingersDown,lastActivity:Math.max(lastTouchActivityAt,lastKeyAt,gamepad.lastUsed),now,scene,idleMs:screenIdleMs});
      if(idle!==screenIdled){screenIdled=idle;void screenAwake.hold(!idle);}}
     const keys=!!touch&&lastKeyboardAt>Math.max(lastTouchAt,gamepad.lastUsed),bicycle=!!touch&&offersBunnyHop();
     if(padNames!==namingPad||flying!==namingFlying||bicycle!==namingBicycle||vehicle!==namingVehicle||jetpack!==namingJetpack||keys!==keysPlayed){
      if(keys!==keysPlayed)touch?.setKeyboard(keys);
      namingPad=padNames;namingFlying=flying;namingBicycle=bicycle;namingVehicle=vehicle;namingJetpack=jetpack;keysPlayed=keys;
      setControlNaming({pad:padNames,flying,bicycle,vehicle,jetpack,keys});hud.refreshHelp();
     }
     if(pad.start)input.onPause();else if(pad.menuMove||pad.menuSelect)padMenu(pad.menuMove,pad.menuSelect);}
    if(sceneDialog.open||loadingCheckpoint()&&!paused)input.clear();
    if(directPlay&&input.consume('Backquote')&&!paused&&!navigation?.open)arsenal.toggle();
    if(input.consume('KeyM'))navigation?.toggle();
    // A menu action can reset the clock inside this callback. A queued RAF can also predate that reset.
    if(last!==frameBaseline)dt=0;
    last=Math.max(now,last);
    const menuHeld=paused||!!navigation?.open||arsenal.open;
    // Poll the menu on every menu tick. Between title redraws there is no
    // running session to present. Loading and in-game overlays still need service.
    if(!started&&paused&&!menuLoading&&!modelLoad&&!navigation?.open&&!arsenal.open&&!heldDrawDue(now)){
      input.finishScriptFrame();
      input.dropPresses();
      return;
    }
    // Measure play on foot, at the wheel and in the air separately. Held frames do not steer mobile quality.
    if(quality?.active){const scene=!!mission&&(mission.runtime.game.cutscene.running||mission.runtime.game.widescreenOn);
     const playing=started&&!menuHeld&&!streamingPaused()&&!interiorTransfer&&!scene&&document.visibilityState==='visible';
     const context:QualityContext=fleet?.occupiedPlane?'aircraft':worldCar?.occupied||fleet?.occupied||fleet?.occupiedBike||fleet?.occupiedBoat||playerPassenger?'vehicle':'foot';
     const change=quality.frame(now,playing,context,touchSettings);
     if(change==='resolution')applyResolution();
     else if(change)applyMeasuredQuality(change);}
    // Pad shake requests expire during gameplay and follow the user's vibration setting.
    {const pads=mission?.runtime.game.pads;if(pads){pads.useVibration=touch?touchSettings.vibration:true;pads.cutsceneRunning=!!mission?.runtime.game.cutscene.running;
      pads.onShake??=padShake;if(!menuHeld)pads.stepShake(dt*1000);}}
    let alpha = 1;
    // CPad::CollectPickupJustDown is PED_ANSWER_PHONE (Tab), and false while DisablePlayerControls.
    if(input.consume('Tab')&&!paused&&!navigation?.open&&!arsenal.open&&!playerControlsDisabled())pickups.collectJustDown();
    // The group buttons, GROUP_CONTROL_FWD (G) and GROUP_CONTROL_BWD (H), on foot (CPlayerPed::ProcessGroupBehaviour,
    // iOS 0x1003615d8): a targeted Families member joins, otherwise the group follows (G) or stays in position (H);
    // holding either for 1.2 s disbands it.
    {
     const onFoot=!remoteMode()&&!paused&&!navigation?.open&&!arsenal.open&&!worldCar?.occupied&&!fleet?.occupied&&!fleet?.occupiedPlane&&!fleet?.occupiedBoat&&!fleet?.occupiedBike&&!carEntry.active;
     const enabled=onFoot&&!!pedestrians;
     // SET_PLAYER_GROUP_RECRUITMENT off (m_bGroupStuffDisabled) stops recruiting, disbanding and BWD's order to stay;
     // FWD still tells the group to follow.
     const stuffDisabled=!!mission?.runtime.game.playerInfo.groupStuffDisabled;
     // In a vehicle the buttons are the vehicle's (G raises an aircraft's gear, H sounds the horn), and the hold counts
     // stand where they were.
     const forward=enabled&&input.consume('KeyG'),back=enabled&&!stuffDisabled&&input.consume('KeyH');
     if(enabled){
      const target=groupTarget(),commandable=pedestrians!.groupCommandable(target),frameMs=dt*1000;
      const fwd=stepGroupButtonHold(groupButtonHeldMs.forward,input.down('KeyG'),commandable,frameMs);groupButtonHeldMs.forward=fwd.count;
      if(!stuffDisabled){
       const bwd=stepGroupButtonHold(groupButtonHeldMs.back,input.down('KeyH'),commandable,frameMs);groupButtonHeldMs.back=bwd.count;
       if(fwd.disband||bwd.disband)pedestrians!.disbandGroup();
      }
     }
     if(enabled&&(forward||back)){
      const result=pedestrians!.groupControl(forward?'forward':'back',groupTarget(),!stuffDisabled);
      // Recruiting shows no text in the original; the recruit answers with a line.
      if(result==='joined'&&mission?.pedSpeechAllowed()!==false){const p=sim.player.position;sound.nativeEngine?.speech('greet',{x:p.x,y:-p.z,z:p.y});}
     }
     // CPad::ConversationYesJustDown and ConversationNoJustDown (Y and N here): CJ says something positive or negative
     // to the ped he targets (with the aim button, the crosshair's ped or the nearest ahead; without it, the nearest
     // ahead within a few steps), and the ped answers (WorldPedestrians.converse).
     const yes=onFoot&&input.consume('KeyY'),no=onFoot&&input.consume('KeyN');
     // A script's conversation waiting for an answer takes it first (CConversationForPed::Update reads the same pad).
     const answered=(yes||no)&&!playerControlsDisabled()&&!!mission?.runtime.game.conversations.answer(yes?'yes':'no');
     if(!answered&&(yes||no)&&!playerControlsDisabled()&&sim.player.health>0&&sim.knockdown===0&&pedestrians){
      if(pedestrians.converse(yes?'yes':'no',talkTarget())!=='none'&&mission?.pedSpeechAllowed()!==false){const p=sim.player.position;sound.nativeEngine?.speech(yes?'greet':'threat',{x:p.x,y:-p.z,z:p.y},Math.abs(Math.floor(p.x*13-p.z*7)));}
     }
    }
    // Vehicle radio tuning (N cycles the 11 stations while driving).
    // N tunes on, Shift+N back; the touch Radio button swiped to the left tunes back too (RadioBack).
    {const on=input.consume('KeyN'),back=input.consume('RadioBack');
     if((on||back)&&!menuHeld&&radioModel!==undefined){const station=sound.nativeEngine?.tuneRadio(back||input.down('ShiftLeft')||input.down('ShiftRight')?-1:1);if(station)hud.radioName(station);}}
    // ProcessPlayerWeapon drops the aim of any non-melee weapon while the player sprints.
    // A weapon aimed with the arm (the pistols, the Uzi and Tec-9) keeps PlayerControlZelda, which sprints on the sprint
    // button while he moves; that sprint (PEDMOVE_SPRINT with m_nWeaponFire) ends the use-gun task. The aimed walk never
    // reports a sprint itself, so the button is read here; ZeldaWeapon's two-handed guns never sprint.
    const armAimInfo=weapons.inventory.info(),armAimed=!!armAimInfo&&!!(armAimInfo.flags&WEAPON_FLAG.aimWithArm);
    // The aim button held with a gun wins over the sprint button: CJ drops out of the sprint into the aimed walk, so
    // aiming works from a sprint as it does from a run (the sprint button is released for the step below too).
    const aimOverridesSprint=input.down('MouseAim')&&weapons.inventory.weapon.kind!=='melee'&&!!armAimInfo&&armAimInfo.fire!=='melee'&&armAimInfo.fire!=='use';
    // Only a real PEDMOVE_SPRINT drops the arm's aim: sprint disabled or a surface that cannot be sprinted on leaves a run.
    const armSprint=armAimed&&!aimOverridesSprint&&(input.down('ShiftLeft')||input.down('ShiftRight'))&&!sim.player.sprintExhausted&&!playerSprintDisabled()&&!surfaceSprintBlocked&&(()=>{const a=input.axes();return Math.hypot(a.x,a.y)>0;})();
    const playerSprinting=(!!render.nativeCharacter?.sprinting||armSprint)&&weapons.inventory.weapon.kind!=='melee'&&!aimOverridesSprint;
    // CTaskSimplePlayerOnFoot, whose ProcessPlayerWeapon aims and fires, is not the task running while a knockdown's fall
    // and get-up (the event-response slot) or the death sequence owns the player, nor while a jump's launch or the
    // in-air task does (CTaskComplexJump replaces it as the primary task until the landing).
    const playerDown=sim.knockdown>0||sim.player.health<=0||render.nativeCharacter?.gettingHit;
    const playerJumping=!!render.nativeCharacter?.jumping&&!sim.jetPack&&!sim.player.swimming;
    // CPad::GetTarget answers false while DisablePlayerControls is set (the script's SET_PLAYER_CONTROL, the skip
    // camera, an arrest), and ProcessPlayerWeapon never runs in a passenger seat.
    // A script's aim (TASK_AIM_GUN_AT_COORD) holds the weapon up whatever the pad, his controls off as they are.
    weapons.aiming=!remoteMode()&&(!!scriptAim&&!paused&&sim.player.health>0&&!worldCar?.occupied&&!fleet?.occupied||!paused&&!arsenal.open&&!navigation?.open&&!playerControlsDisabled()&&!law.arrested&&!playerPassenger&&!worldCar?.occupied&&!fleet?.occupiedPlane&&!fleet?.occupiedBoat&&!fleet?.occupiedBike&&!sim.player.swimming&&!sim.climbing&&!playerSprinting&&!carEntry.active&&!bikeMount.active&&!playerDown&&!playerJumping&&input.down('MouseAim'));
    // ProcessPlayerWeapon: aiming a b1stPerson weapon puts the camera in its weapon mode; releasing the button leaves it.
    const firstPerson=weapons.aiming?firstPersonMode(weapons.inventory.selected,weapons.inventory.info()):undefined;
    // ProcessPlayerWeapon puts the camera in MODE_AIMWEAPON only for a weapon it aims: with nothing locked (the mouse camera
    // clears the lock) a melee weapon, a thrown one or a used one (goggles, detonator, parachute) sets lookAtTarget and the
    // follow camera stays.
    const aimCamera=weapons.aiming&&(!!firstPerson||(f=>f==='instant'||f==='area')(weapons.inventory.info()?.fire));
    render.aiming=aimCamera;render.targetHeld=weapons.aiming;render.firstPerson=firstPerson;weapons.firstPerson=firstPerson;
    if(!firstPerson||menuHeld||streamingPaused()||interiorTransfer||pendingScopeFire!==weapons.inventory.selected)pendingScopeFire=undefined;
    // PED_SNIPER_ZOOM_IN and ZOOM_OUT held: PgUp and PgDn, with the optional X and Z.
    render.zoomInput.held=input.down('PageUp')||input.down('KeyX')?1:input.down('PageDown')||input.down('KeyZ')?-1:0;
    // Scripts read the raw mouse delta even when the camera and weapon tasks use it first.
    if(paused||navigation?.open||arsenal.open)padsAfterPause=true;
    if(missionCanStep())input.sampleMissionMouse();
    else input.finishScriptFrame();
    let aimCameraPrepared=false;
    exitJustDown=false;
    if (!paused&&!streamingPaused()&&!interiorTransfer&&!navigation?.open&&!arsenal.open) {
      worldCar=carEntry.car??fleet?.nearest()??(worldCar?.disposed?undefined:worldCar);
      // CTaskComplexLeaveCar keeps asking CanPedJumpOutCar each frame, slowing the aircraft, until the pilot can go.
      const pilotPlane=fleet?.occupiedPlane;
      if(playerOutOfAction()){
        passengerExitPending=false;
        if(pilotPlane)pilotPlane.exitPending=false;
      }
      const planeExitReady=pilotPlane?.exitPending&&pilotPlane.leaveMode()!=='wait';
      if(planeExitReady)pilotPlane.exitPending=false;
      if(passengerExitPending){const ride=playerPassenger;if(!ride)passengerExitPending=false;else if(ride.car.disposed){passengerExitPending=false;leavePassengerSeat();}else if(ride.car.canStepOut()?leavePassengerSeat(false,true):ride.car.canJumpOut()&&leavePassengerSeat(false,true,true))passengerExitPending=false;}
      // CPad::DisablePlayerControls (SET_PLAYER_CONTROL off): every pad query answers 0, the exit button included.
      // A ledge drop uses the held level below. Retire the press here so it cannot board a vehicle on landing.
      const clickBeforeEntry=input.pressedBefore('MouseClick','KeyF');
      exitJustDown=input.consumeVehicleButton(!!phones.get('player')?.onCall)&&!sim.climbing&&!remoteMode()&&!playerControlsDisabled()&&!padSwitchedOff('enterCar');
      if(!sim.climbing&&(exitJustDown||planeExitReady)&&!fleet?.entryPlane){
        // CTaskSimpleJetPack reads the exit-vehicle button itself, to drop the pack.
        if(sim.jetPack){/* the jetpack task owns the button */}
        // A passenger leaves through CTaskComplexLeaveCar too: CTaskSimpleCarWaitToSlowDown (SLOW_ENOUGH_TO_STEP_OR_JUMP,
        // TaskSimpleCarWaitToSlowDown.cpp:66-71) holds him in the seat until the car can be stepped or jumped out of.
        else if(playerPassenger)passengerExitPending=true;
        // The original gives no text for any of the vehicle refusals and notices below; the calls keep their effects.
        else if(sim.player.swimming){}
        // On foot the button picks a stealable object up or sets it down before it looks for a car.
        else if(!worldCar?.occupied&&!fleet?.occupied&&!fleet?.occupiedBike&&!fleet?.occupiedBoat&&!fleet?.occupiedPlane&&!carEntry.active&&mission?.playerStealKey()){}
        else{
        // Entry/exit clips resolve through the model's handling anim group; a first
        // miss starts the block load and falls back to the immediate warp this once.
        const planeSteps=(target:import('./simulation/WorldPlane').WorldPlane,phase:'getin'|'getout')=>{
         const slots=planeEntrySlots(target.assets.animGroup,phase);
         if(!slots)return undefined;
         const clips=slots.map(s=>({def:s,clip:carEntry.clips.peek(s.file,s.name)}));
         if(clips.some(c=>!c.clip))return undefined;
         return clips.map(c=>({clip:c.clip!,clipName:c.def.name.toLowerCase()}));
        };
        const installPlaneSteps=(steps:{clip:import('./assets/ifp').NativeAnimation;clipName:string}[])=>render.nativeCharacter?.installVehicleClips(Object.fromEntries(steps.map(s=>[s.clipName,s.clip])));
         if(fleet?.occupiedPlane){
          const exiting=fleet.occupiedPlane;
          const leave=exiting.leaveMode();
          if(leave==='wait')exiting.exitPending=true;
          // In the air a step or a jump both leave with the aircraft's velocity; the parachute is the player's choice after.
          else if(!exiting.grounded)exiting.exitAir();
          else if(leave==='jump'){const foot=exiting.exitFoot();if(foot)exiting.jumpOutOnGround(foot);}
          else{const blocked=exiting.exitCheck();
          if(!blocked){const foot=exiting.exitFoot();if(foot){const steps=planeSteps(exiting,'getout');if(steps){installPlaneSteps(steps);exiting.beginExit(foot,steps);}else exiting.finishExit(foot);}}}
         }
        else if(fleet?.occupiedBoat)fleet.occupiedBoat.interact();
        else if(fleet?.occupiedBike){const bike=fleet.occupiedBike;if(bikeMount.active){}else if(!bikeMount.ready(bike))bike.interact();else if(!bikeMount.dismount(bike))bikeMount.message=undefined;}
        else if(carEntry.seated)carEntry.exit();
        else if(carEntry.phase==='approach')carEntry.cancel();
        else if(bikeApproach)bikeApproach=undefined;
        else if(!carEntry.active&&!bikeMount.active){
          // A turn can put a different car ahead between two prompt updates.
          // If the pictured ride is gone, refresh the choice for the next tap.
          const shown=input.heldBy('KeyF','touch')?touchEntry:undefined;
          const target=entryTarget(shown);
          if(shown&&!target)nextEntrySearchMs=0;
          if(target?.kind==='car')carEntry.enter(target.vehicle);
          else if(target&&sim.knockdown===0){
           // Only the car approach can wait for the player to stand up.
           if(target.kind==='bike')bikeApproach=BikeApproach.start(target.vehicle,bikeMount,bikeEntryBlocked);
           else if(target.kind==='boat')target.vehicle.interact();
           else{
            const plane=target.vehicle,steps=planeSteps(plane,'getin');
            if(steps){installPlaneSteps(steps);plane.beginEnter(steps);}else plane.finishEnter();
           }
          }
          // An earlier camera click can still be queued when the walk starts.
          // Only a subsequent click should interrupt the approach.
          if(clickBeforeEntry&&(bikeApproach||carEntry.active))input.consume('MouseClick');
        }
        }
      }
      if(openingHoldAt!==undefined&&!mission&&performance.now()-openingHoldAt>45000){openingHoldAt=undefined;cameraFade.fade(1000,1,gameTimeMs);}
      if(input.consume('KeyT')&&!playerControlsDisabled()&&fleet?.controlledPlane)fleet.controlledPlane.toggleVtol();
      const gearKey=input.consume('KeyG'),gearPlane=fleet?.controlledPlane;
      if(gearPlane){
        // ProcessControlInputs uses the vehicle's submission button for the landing gear.
        const submissionKey=input.consume('Digit2'),submissionNumpad=input.consume('NumpadAdd');
        if((gearKey||submissionKey||submissionNumpad)&&!playerControlsDisabled())gearPlane.toggleGear();
      }
      elapsed += dt;
      const cycleCamera = input.consume('KeyV'), alternateCamera = input.consume('Home');
      // The original switches camera modes without any text.
      if (cycleCamera || alternateCamera) render.cycleCameraDistance();
       // CTaskSimpleDuck::CanPedDuck: never from a run or sprint, and only with a melee or "use" weapon, the spray can or
       // one flagged for crouch-fire; PlayerControlDucked stands the player up once it fails.
       // CTaskSimpleDuck::CanPedDuck refuses only PEDMOVE_RUN and PEDMOVE_SPRINT (TaskSimpleDuck.cpp:96-99).
       const duckable=()=>{const info=weapons.inventory.info(),w=weapons.inventory.weapon;const moving=(sim.footMove==='run'||sim.footMove==='sprint')&&!sim.player.crouched;
        return !moving&&(w.kind==='melee'||w.id===41||!info||info.fire==='melee'||info.fire==='use'||!!(info.flags&WEAPON_FLAG.crouchFire));};
       // PlayerControlZelda starts the duck, so only while CTaskSimplePlayerOnFoot runs: not in the air, swimming,
       // climbing, knocked down or dying.
       if(input.consume('KeyC')&&!playerControlsDisabled()&&!padSwitchedOff('duck')&&!playerDown&&!playerJumping&&
          sim.hitHead===0&&sim.player.grounded&&!sim.player.swimming&&!sim.climbing&&!sim.jetPack&&!playerAttached&&
          !remoteMode()&&!playerPassenger&&!worldCar?.occupied&&!fleet?.occupied&&!fleet?.occupiedPlane&&!fleet?.occupiedBoat&&
          !fleet?.occupiedBike&&!fleet?.entryPlane&&!bikeMount.active&&!bikeApproach&&!carEntry.active&&!duck.rolling&&
          (sim.player.crouched||duckable())){
        const refusal=sim.toggleCrouch();
        if(refusal&&!hud.messageShowing)hud.message(refusal,1800);
       }else if(sim.player.crouched&&!duck.rolling&&!duckable())sim.setCrouched(false);
      if(input.consume('KeyP')){
        if(document.pointerLockElement===canvas){overlayReleasedLock=true;document.exitPointerLock();}
        else canvas.requestPointerLock()?.catch(()=>hud.message('Pointer lock unavailable. Drag to look.'));
      }
      if (input.consume('KeyL')) canvas.requestPointerLock()?.catch(() => hud.message('Pointer lock unavailable. Drag to look.'));
      // CTimer::SetTimeScale(0.3) while a unique stunt jump plays.
      const tSteps=performance.now(),populationBefore=frameProfile.population;
      // The scope uses the weapon-cycle buttons for zoom. Read them before resolving the aim view.
      if(firstPerson){
       const zoomIn=input.consume('WheelPrevious'),zoomOut=input.consume('WheelNext'),left=input.consume('KeyQ'),right=input.consume('KeyE');
       if(zoomIn||zoomOut||left||right)render.zoomInput.notch=zoomIn||left?1:-1;
      }
      if(!scriptAim)aimCameraPrepared=render.prepareAimCamera(dt,input,elapsed);
      stepSnapShot(dt);
      const scale=savedTransfer||savedTransferInstalling||scriptAreaHold?0:timeScale();
      alpha = clock.advance(dt*scale, (step,endMs,endFrame,remaining) => {
        // DOM events and animation timestamps share a clock. Convert the
        // remaining simulated time back to wall time before sampling.
        input.frameStart(now-remaining*1000/scale);
        const gameFrameDue=endFrame!==gameFrameCounter;
        sim.beginPlayerBreathFrame(step);
        if(walkDemo&&importedScene){
          if(!weatherStarted){weatherStarted=true;weather.setAppropriateNow(sim.player.position.x,-sim.player.position.z);}
          const today=((sim.timeMinutes%1440)+1440)%1440,angle=today*Math.PI/720,sun=[.7+Math.sin(angle),-.7,.2-Math.cos(angle)],camera=render.camera.position;
          // CGame::Process calls CWeather::Update once a frame: at the PC frame limiter's 30 fps, with CTimer's 50/30
          // step and m_FrameCounter counting those frames (its lightning odds are per call).
          if(gameFrameDue){
            const tunnelForward=cullZones.camTunnelLighting?render.camera.getWorldDirection(weatherCameraForward):undefined;
            if(tunnelForward)tunnelForward.y=-tunnelForward.z;
            weather.update({clock:{hours:Math.floor(today/60),minutes:Math.floor(today%60),seconds:Math.floor(today%1*60)},timeMs:Math.floor(endMs),frame:endFrame,timeStep:50/30,camera:{x:camera.x,y:-camera.z,z:camera.y},sunZ:sun[2]/Math.hypot(...sun),noRain:cullNoRain(),tunnelForward});
            const sideLook=render.bumperView&&!render.fixedCamera&&render.glance!=='none';
            const ride=sideLook?playerRide():undefined,covered=ride&&(isScriptCar(ride)?ride.car.hasRoof:(ride.modelFlags&MODEL_FLAG.convertible)===0);
            worldFx.weather(weather,cullNoRain()||(mission?.runtime.game.currentArea??0)!==0||playerAreaCode!==0||!!covered);
            // CWeather::Update's thunder shakes the pad too: 40 × the lightning's duration + 100 ms at (duration + 40) × 2.
            if(weather.thunder){sound.nativeEngine?.thunder();const shake=thunderShake(weather.thunder.duration);mission?.runtime.game.pads.startShake(0,shake.time,shake.frequency,0,gameTimeMs);}
          }
          localLighting.setWeatherState(weather.state());
          render.lighting.water.wavyness=weather.wavyness;
        }
         gangWars?.update(step*1000);
         {
          const ridden=playerRide();
          law.tick(step,sim.player.health>0,{
           countryside:weather.region===WEATHER_REGION.default||weather.region===WEATHER_REGION.desert,
           indoors:(mission?.runtime.game.currentArea??render.lighting.area)!==0,
           protectedRide:!!ridden&&(ridden instanceof WorldPlane||LAW_ENFORCEMENT_MODELS.has(ridden.modelId)),
          });
         }
        // StreamParachuteWeapon while in a plane or helicopter, and GivePlayerParachute as the player leaves it.
        // The parachute timer and CStats' counters step once per game frame (30 fps), each truncating its frame's
        // milliseconds to 33 as CTimer::GetTimeStepInMS does; per 60 Hz step they lost 4%.
        if(gameFrameDue){
         // CPad samples horn history once a game frame. The vehicle updates the siren traffic reads before audio service.
         const hornVehicle=(worldCar?.occupied?worldCar:fleet?.occupied)??fleet?.occupiedBike;
         const canUseHorn=!!hornVehicle&&!playerControlsDisabled();
         hornInput.process(hornVehicle,canUseHorn&&(input.down('CapsLock')||input.down('KeyH')),canUseHorn&&NATIVE_SIREN_MODELS.has(hornVehicle.modelId));
         // AI cars count their horn down and honk when blocked. Sirens chirp when (seed ^ rand) & 0xFF is 0xAD.
         for(const car of fleet?.cars??[])if(!car.occupied){if(car.horn.counter)car.horn.counter--;playHornIfNecessary(car);if(car.siren&&Math.random()*256<1)car.horn.counter=45;}
        }
        // CPlayerInfo::Process's two-wheel, wheelie and stoppie counters, once a game frame. A quad is CAutomobile there
        // (its two axles here stand in for the four lines); the port's boats, planes and helicopters count as other.
        if(gameFrameDue&&mission){
         const car=worldCar?.occupied?worldCar:fleet?.occupied,bike=fleet?.occupiedBike,frame=1/30;
         const moved=(v:{x:number;y:number;z:number})=>Math.hypot(v.x,v.y,v.z)*frame;
         mission.runtime.game.wheelStats.process({timeStep:50*frame,vehicle:car?{kind:'car',compression:car.suspensionCompression,contactWheels:car.wheelsOnGround,
          damageIntensity:car.collisionIntensity,movingSpeed:moved(car.car.body.linvel())}:bike?(()=>{
          const ratios=bike.wheelSuspensionRatios,movingSpeed=moved(bike.body.linvel());
          return bike.quad?{kind:'car' as const,compression:[ratios[0],ratios[2],ratios[1],ratios[3]] as const,contactWheels:bike.wheelContactPoints,damageIntensity:0,movingSpeed}
           :{kind:'bike' as const,ratios,damageIntensity:0,movingSpeed};})()
          :fleet?.occupiedBoat||fleet?.occupiedPlane?{kind:'other'}:undefined});
        }
        {const plane=playerAircraft();if(gameFrameDue)parachuteTimer.step(1000/30,plane?{heightOverGround:plane.altitude}:undefined);
         // GivePlayerParachute: GiveWeapon(PARACHUTE, 1, true) and SetSavedWeapon(PARACHUTE), so ReplaceWeaponWhenExitingVehicle
         // hands the parachute back rather than whatever was held before boarding.
         if(inAircraft&&!plane&&parachuteTimer.wantsParachute&&sim.player.health>0&&weapons.inventory.give(WEAPON_PARACHUTE,1)){weapons.inventory.select(WEAPON_PARACHUTE);if(driverSavedWeapon!==undefined)driverSavedWeapon=WEAPON_PARACHUTE;void weaponView.equip(WEAPON_PARACHUTE);}
         inAircraft=!!plane;}
        {const game=mission?.runtime.game;
         if(game&&statReactions&&sim.player.health>0){
          const bike=fleet?.occupiedBike,onFoot=!worldCar?.occupied&&!fleet?.occupied&&!bike&&!fleet?.occupiedBoat&&!fleet?.occupiedPlane&&!playerPassenger;
          if(gameFrameDue&&onFoot&&!sim.player.swimming&&sim.footMove==='sprint')statReactions.sprinting(1000/30);
          else if(gameFrameDue&&onFoot&&!sim.player.swimming&&sim.footMove==='run')statReactions.running(1000/30);
          // CBike counts four wheel contact points; the quad's native appearance routes to automobile driving skill.
          if(gameFrameDue&&motorbikeTraining&&bike?.motorbike&&!bike.quad){
           const v=bike.body.linvel(),f=Math.fround,velocity:[number,number,number]=[f(v.x/50),f(-v.z/50),f(v.y/50)];
           // The captured CPlayerInfo dispatch skips exact zero native squared speed.
           if(motorbikeTrainingMoving(velocity)){
            const result=motorbikeTraining.step(50/30,{velocity,contactWheels:bike.wheelContactPoints,skill:progression.bikeSkill},game.showUpdateStats);
            if(result.skill!==progression.bikeSkill)game.stats.set(229,result.skill);
            for(const message of result.messages)displayStatUpdate(message.increase,message.stat,message.value);
           }
          }
          const car=worldCar?.occupied?worldCar:fleet?.occupied,quad=bike?.quad?bike:undefined;
          if(gameFrameDue&&drivingTraining&&!law.arrested&&(car||quad)){
           const v=(car?car.car.body:quad!.body).linvel(),f=Math.fround,velocity:[number,number,number]=[f(v.x/50),f(-v.z/50),f(v.y/50)];
           // The selected CPlayerInfo caller skips zero native squared speed; partial work pauses in a stopped car.
           if(f(f(f(velocity[0]*velocity[0])+f(velocity[1]*velocity[1]))+f(velocity[2]*velocity[2]))>0){
            const wheels=car?car.wheelsOnGround:(()=>{const w=quad!.wheelContacts();return 2*(Number(w.front)+Number(w.rear));})();
            const result=drivingTraining.step(50/30,{velocity,automobile:true,contactWheels:wheels,skill:progression.drivingSkill},game.showUpdateStats);
            if(result.skill!==progression.drivingSkill)game.stats.set(160,result.skill);
            for(const message of result.messages)displayStatUpdate(message.increase,message.stat,message.value);
           }
          }
         }
         if(game&&sim.player.health>0)hunger.update(Math.floor(sim.timeMinutes/60)%24,cheats.isActive('neverHungry'),playerControlsDisabled()||game.menus.numInUse>0||remoteMode()||game.widescreenOn||!!navigation?.open||arsenal.open||game.cutscene.running||!!playerAttached,{
          fat:()=>game.stats.get(21),muscle:()=>game.stats.get(23),decrementFat:v=>{game.stats.decrement(21,v);displayStatUpdate(false,21,v);},decrementMuscle:v=>{game.stats.decrement(23,v);displayStatUpdate(false,23,v);},
          hurt:v=>{sim.player.health-=v;},rumble:()=>{game.pads.startShake(0,400,110,0,gameTimeMs);},helpMessage:()=>hud.help(gxtHudText(gxtText('NOTEAT',"You're hungry. Eat something to keep your strength up."))),
         });}
        // CTimer game time drives the native hold, fade and respawn sequence.
        // CTimer::m_snTimeInMilliseconds: whole milliseconds of the time played. Flooring each 60 Hz step lost 4%.
        scriptQuaternionMatrices=undefined;
        previousGameTimeMs=gameTimeMs;gameTimeExact=endMs;gameTimeMs=Math.floor(endMs);gameFrameCounter=endFrame;
        // CEntity::PreRender: every animated material adds this step's seconds (MaterialUpdateUVAnimCB).
        importedScene?.advanceUvAnimations(step);
        cameraFade.process(step);sound.setFaderScalingFactor(cameraFade.faderScalingFactor);
        gameLogic.update(gameTimeMs,previousGameTimeMs,gameLogicWorld,cityUnlocked(),nativeLevelAt);
        // CGameLogic::Update then UpdateSkip, with the D-pad right's edge for this frame.
        {const down=!!mission&&mission.runtime.game.pads.pads[0].dpadRight>0;skipButtonPressed=down&&!skipButtonDown;skipButtonDown=down;}
        gameLogic.updateSkip(gameTimeMs,skipWorld);
        applyPlayerDamageEvents();
        const entryBusy=!!fleet?.entryPlane;
        const onFoot=!remoteMode()&&!worldCar?.occupied&&!fleet?.occupiedPlane&&!fleet?.occupiedBoat&&!fleet?.occupiedBike&&!playerPassenger&&!entryBusy&&!bikeMount.active&&(!carEntry.active||carEntry.phase==='approach');
        const fireDisabled=playerControlsDisabled()||padSwitchedOff('fireWeapon');
        // Read the held button before ticking weapon tasks, including throw charge and gun-butt recovery.
        const mouseFires=weapons.aiming||document.pointerLockElement===canvas;
        weapons.fireHeld=onFoot&&!fireDisabled&&sim.knockdown===0&&sim.player.health>0&&((mouseFires||input.mouseFireClaimed)&&input.down('MouseFire')||input.down('ControlLeft')||input.down('ControlRight'));
        weapons.tick(step,weapons.aiming?{origin:{...render.camera.position},direction:aimDirection()}:undefined,
         (fleet?.occupiedBike||worldCar?.occupied&&carEntry.phase==='seated'&&worldCar.modelId!==432&&worldCar.modelId!==601)&&mission?.runtime.game.playerInfo.canDoDriveBy!==false?gameTimeMs:undefined);
        applyPlayerDamageEvents();
        // The touch controls' aim assist (input/aimAssist): an aimed gun in the follow camera eases onto the eligible target nearest
        // the crosshair that the camera can see. A swipe switches targets, as the mobile ports' lock-on does: while the
        // finger turns the camera the target held is not favoured, so the ped the swipe ends on is taken.
        {const w=weapons.inventory.weapon,info=weapons.inventory.info();
         const assist=touch&&touchSettings.aimAssist&&weapons.aiming&&!render.firstPerson&&(w.kind==='bullet'||w.kind==='shotgun')&&info&&info.fire!=='melee'&&sim.player.health>0;
         if(assist){const origin=render.camera.position,target=pickAimTarget(weapons.automaticAimTargets(),{origin,direction:aimDirection()},sim.player.position,playerAimReach(w.kind,info),render.lookingAround?undefined:aimAssistHandle,c=>
           aimVisible(sim.world,origin,c,handle=>!!(fleet?.carByBody(handle)||fleet?.vehicleByBody(handle))));
          aimAssistHandle=target?.handle;render.aimAssist=target?.position;}
         else{aimAssistHandle=undefined;render.aimAssist=undefined;}}
        // CTaskSimplePlayerOnFoot raises CEventGunAimedAt on a locked ped. With the mouse there is no lock; the ped under
        // the crosshair (m_p3rdPersonMouseTarget, from the stubbed Compute3rdPersonMouseTarget) gets it instead.
        if(onFoot&&weapons.aiming&&weapons.lock&&weapons.inventory.info()?.fire==='instant')pedestrians?.gunAimedAt(weapons.lock.handle,{...sim.player.position});
        // CPed::ProcessBuoyancy: the ped origin (a unit above the feet) 0.6 under the surface starts the in-water task.
        const swimWater=render.lighting.water.levels?.level(sim.player.position.x,-sim.player.position.z,sim.player.position.y);
        // ProcessBuoyancy's tail for a player outside the swim task: his head bone (plus 0.1) under the surface loses
        // breath at x1 (HandlePlayerBreath) and drowns him, floored in a channel or wading a steep bank.
        if(onFoot&&!sim.player.swimming&&swimWater!==undefined&&sim.player.health>0){const head=render.nativeCharacter?.headPosition();
         if(head&&head.y+.1<swimWater)sim.handlePlayerBreath(step,true,1);}
        // PED_CYCLE_WEAPON_LEFT and _RIGHT: the PC defaults Q and E, and the mouse wheel. (In a vehicle Q and E look aside.)
        const cycleLeft=input.consume('KeyQ'),cycleRight=input.consume('KeyE');
        const next=input.consume('WheelNext')||onFoot&&cycleRight,previous=input.consume('WheelPrevious')||onFoot&&cycleLeft;
        // CTaskComplexUseGoggles sets m_bDontAllowWeaponChange for as long as the goggles go on or come off.
        if(!render.firstPerson&&onFoot&&!sim.jetPack&&!weapons.goggles&&!playerControlsDisabled()&&!padSwitchedOff('cycleWeapon')&&(next||previous)){const before=weapons.inventory.selected;weapons.inventory.cycle(next?1:-1);if(weapons.inventory.selected!==before){weapons.inventory.loadClipForNewWeapon();weapons.attackButtonCounter=0;}void weaponView.equip(weapons.inventory.selected);}
        // SA has no reload control: CWeapon::Fire reloads when a clip runs out.
        const mouse=input.consume('MouseFire'),leftFire=input.consume('ControlLeft'),rightFire=input.consume('ControlRight'),key=leftFire||rightFire,click=input.consume('MouseClick');
        // The left button fires whenever it is not dragging the camera: aiming, under pointer lock, or a short click.
        if(onFoot&&mouseFires&&(mouse||input.down('MouseFire')))input.claimMouseFire();
        // CPad::GetWeapon is the held button: every gun keeps firing at its own rate while it is down.
        const held=weapons.inventory.weapon.automatic||['bullet','shotgun','rocket','guided','camera'].includes(weapons.inventory.weapon.kind);
        const firing=fireDisabled?false:held?(mouseFires&&input.down('MouseFire')||input.down('ControlLeft')||input.down('ControlRight')||key||mouseFires&&mouse||click):(mouseFires&&mouse||click||key);
        // The minigun's use-gun task runs while it is aimed or fired: its barrel spins up, and spins dry without a shot.
        {const miniUse=onFoot&&weapons.inventory.selected===38&&(weapons.aiming||firing);weaponView.stepGunSpin(step,miniUse);if(miniUse&&!firing)sound.nativeEngine?.minigunSpin();}
        {const justDown=mouseFires&&mouse||click||key;if(justDown&&onFoot&&!playerControlsDisabled()&&!sim.player.swimming){const fail=weapons.fireFailEvent();if(fail!==undefined)sound.frontend(fail);}}
        // CTaskSimplePlayerOnFoot's weapon control does not run under the climb task.
        // No gun fires while the player sprints (m_nMoveState != PEDMOVE_SPRINT); a sprinting swing is the moving attack.
        // Aimed without bMoveFire, a gun waits for m_MoveCmd to settle before it fires (CTaskSimpleUseGun::StartAnim).
        // Firing wins over moving: CTaskSimpleUseGun::SetMoveAnim drops move control while the last command is FIRE on
        // a weapon without bMoveFire, so CJ plants and shoots rather than walking on without a shot.
        const openingScope=!!render.firstPerson&&!render.firstPersonReady;
        gunFiring=firing&&!openingScope;
        // CTaskSimpleJetPack::ProcessControlInput fires only an instant-hit weapon aimed with the arm.
        stepJetPackWeapon();
        // The drive task is gone once the getout, the drag-out or the jump-out starts: no drive-by from then on, and
        // the leaving task gives the weapon back (ReplaceWeaponWhenExitingVehicle) as it starts.
        const leavingCar=carEntry.phase==='getOut'||carEntry.phase==='draggedOut'||carEntry.phase==='jumpOut'||carEntry.phase==='crawlOut';
        // CTaskSimpleCarGetOut gives the weapon back (ReplaceWeaponWhenExitingVehicle) as its clip starts, not once he is out.
        stepDriverWeapon(!!(worldCar?.occupied&&!leavingCar||fleet?.occupied&&!(leavingCar&&carEntry.car===fleet.occupied)||fleet?.occupiedBoat||fleet?.occupiedBike||fleet?.occupiedPlane));
        const jetFireAllowed=!sim.jetPack||!jetWeaponHidden&&(()=>{const info=weapons.inventory.info();return !!info&&info.fire==='instant'&&!!(info.flags&WEAPON_FLAG.aimWithArm);})();
        const targetFacing=!openingScope&&weapons.aiming&&(aimCamera||weapons.inventory.weapon.kind==='melee'&&!sim.player.crouched)?render.yaw+Math.PI:undefined;
        const canFireOnFoot=onFoot&&!fireDisabled&&jetFireAllowed&&sim.knockdown===0&&!render.nativeCharacter?.gettingHit&&!playerJumping&&!sim.climbing&&!law.arrested&&!weapons.stealth&&!duck.rolling&&!(render.nativeCharacter?.sprinting&&weapons.inventory.weapon.kind!=='melee'&&!weapons.aiming);
        // ProcessPlayerWeapon returns after requesting the scope. Carry a browser tap to the first step with its view.
        if(canFireOnFoot&&openingScope&&!render.fixedCamera){
         if(firing)pendingScopeFire=weapons.inventory.selected;
        }else{
         const scopeTap=!!render.firstPerson&&pendingScopeFire===weapons.inventory.selected;
         pendingScopeFire=undefined;
         if(canFireOnFoot&&!openingScope&&(firing||scopeTap)){
          gunFiring=true;
          weapons.fire({origin:render.camera.position,direction:aimDirection()},targetFacing,aimAssistHandle);
         }
        }
        // Drive-by: Ctrl fires the selected one-handed weapon from the driven car or boat (CTaskSimpleGangDriveBy port).
        // CPad::GetCarGunFired and CarGunJustDown answer false while DisablePlayerControls is set: no vehicle weapon fires.
        const carGunOff=playerControlsDisabled();
        // CAutomobile::ProcessControl skips DoDriveByShootings in the S.W.A.T. van and the Rhino (their gun is the car's),
        // and SET_PLAYER_CAN_DO_DRIVE_BY off leaves the driver no drive-by weapon.
        const driveByAllowed=mission?.runtime.game.playerInfo.canDoDriveBy!==false;
        // CPad::GetCarGunFired: the fire button (the mouse, or Ctrl) fires a vehicle's gun and the rider's drive-by.
        // The drive-by is the SMG slot's weapon (CTaskSimpleGangDriveBy takes it whatever is in hand), so it is put in
        // hand when the trigger is pulled with another selected.
        const drivebyReady=()=>{const inv=weapons.inventory,smg=[28,29,32].includes(inv.selected)?inv.selected:inv.inSlot(inv.slotOf(28));if(smg===undefined)return false;if(inv.selected!==smg)inv.select(smg);return true;};
        // Without pointer lock the left button also drags the camera round the vehicle: held still it is the trigger (an
        // automatic keeps firing), and a click fires one round.
        const drivebyPulled=()=>(weapons.inventory.weapon.automatic?(input.down('ControlLeft')||input.down('ControlRight')||mouseFires&&input.down('MouseFire')||input.stillHold()||key||mouseFires&&mouse||click):key||mouseFires&&mouse||click||mouse)&&drivebyReady();
        const driveByLook=driveByLookSide();let carDriveByShot:{car:import('./simulation/WorldCar').WorldCar;look:'left'|'right'}|undefined;carEntry.driveByInput=undefined;
        if(worldCar?.occupied&&carEntry.phase==='seated'&&!leavingCar&&worldCar.modelId!==432&&worldCar.modelId!==601){
         const permitted=driveByAllowed&&!carGunOff&&!law.arrested&&!weapons.stealth,drivebyTrigger=permitted&&drivebyPulled(),look=permitted?driveByLook:'forward',inv=weapons.inventory;
         if(driveByAllowed)inv.prepareDriveBy(gameTimeMs,look!=='forward');const ammo=inv.ammo.get(inv.selected);
         carEntry.driveByInput={enabled:driveByAllowed&&DRIVER_DRIVEBY_WEAPONS.includes(inv.selected),fire:drivebyTrigger?1:0,left:look==='left',right:look==='right',ammo:ammo?ammo.clip+ammo.reserve:0,low:!!(worldCar.modelFlags&MODEL_FLAG.low)};
         if(drivebyTrigger&&look!=='forward')carDriveByShot={car:worldCar,look};
        }
        // CAutomobile::TankControl: the Rhino's turret follows the camera and Ctrl fires the cannon every 800 ms.
        const tank=fleet?.occupied?.modelId===432?fleet.occupied:undefined;
        if(tank&&!law.arrested){
         tank.onCrushCar=other=>law.crime(CRIME.explosion,other.crimeKey);
         const q=tank.car.body.rotation(),tq=new Quaternion(q.x,q.y,q.z,q.w),front=render.camera.getWorldDirection(scratchAim).clone().applyQuaternion(tq.clone().invert());
         // Off the camera's string (first person here) the turret takes the car-gun stick at its rates instead.
         const turretStick={leftRight:(Number(input.down('Numpad6'))-Number(input.down('Numpad4')))*128,upDown:(Number(input.down('Numpad2'))-Number(input.down('Numpad8')))*128};
         tankTurret=render.firstPerson?stepTankTurretPad(turretAims.get(tank)??initialTankTurret(),turretStick,step*50):stepTankTurret(turretAims.get(tank)??initialTankTurret(),{x:front.x,y:-front.z,z:front.y},step*50);turretAims.set(tank,tankTurret);
         tank.setTurret(tankTurret.yaw,tankTurret.pitch);
         const nowMs=elapsed*1000;
         // CarGunJustDown: a fresh press fires, once the last shot is 800 ms old; holding the button fires no more.
         const gunDown=!carGunOff&&(input.down('ControlLeft')||input.down('ControlRight')||input.down('MouseFire')),gunJustDown=gunDown&&!tankGunWasDown;tankGunWasDown=gunDown;
         if(gunJustDown&&nowMs>tankLastFire+TANK_FIRE_INTERVAL_MS){
          tankLastFire=nowMs;
          const local=tankShotDirection(tankTurret),dir=new Vector3(local.x,local.z,-local.y).applyQuaternion(tq);
          const muzzle=tank.muzzleWorld()??(()=>{const m=tankDefaultMuzzle(tankTurret),p=tank.car.body.translation(),o=new Vector3(m.x,m.z,-m.y).applyQuaternion(tq);return new Vector3(p.x+o.x,p.y+o.y,p.z+o.z);})();
          const length=dir.length()||1,unit={x:dir.x/length,y:dir.y/length,z:dir.z/length};
          const hit=sim.world.castRay(new RAPIER.Ray(muzzle,unit),TANK_SHOT_RANGE*length,true,undefined,undefined,undefined,tank.car.body);
          // The blast stands back 4% of the way from the hit toward the turret (colPoint - (colPoint - turret) * 0.04).
          const end=hit?hit.timeOfImpact*.96:TANK_SHOT_RANGE*length;
          const explosion={x:muzzle.x+unit.x*end,y:muzzle.y+unit.y*end,z:muzzle.z+unit.z*end};
          weapons.tankCannonExplosion(explosion);
          const mass=tank.assets.handling.values.mass;
          tank.car.body.applyImpulseAtPoint({x:-dir.x*TANK_RECOIL*50*mass,y:-dir.y*TANK_RECOIL*50*mass,z:-dir.z*TANK_RECOIL*50*mass},muzzle,true);
         }
        }
        // CAutomobile::FireTruckControl for the Fire Truck and the S.W.A.T. tank under the player; the cannon's sections
        // live on (CWaterCannons::Update) after the gun is released or the truck left.
        cannonClock+=step;const cannonFrameDue=cannonClock>=1/30;if(cannonFrameDue)cannonClock-=1/30;
        const cannonCar=fleet?.occupied&&CANNON_MODELS.has(fleet.occupied.modelId)?fleet.occupied:undefined;
        if(cannonCar&&!law.arrested){
         const swat=cannonCar.modelId===601,q=cannonCar.car.body.rotation(),cq=new Quaternion(q.x,q.y,q.z,q.w),front=render.camera.getWorldDirection(scratchAim).clone().applyQuaternion(cq.clone().invert());
         cannonAim=stepFireTruckAim(cannonAims.get(cannonCar)??initialCannonAim(),{x:front.x,y:-front.z,z:front.y},step*50,swat);cannonAims.set(cannonCar,cannonAim);
         cannonCar.setCannon(cannonAim.yaw);
         cannonFiring=!carGunOff&&(input.down('ControlLeft')||input.down('ControlRight')||input.down('MouseFire'));
         if(cannonFiring&&cannonFrameDue){
          const local=cannonDirection(cannonAim),dir=new Vector3(local.x,local.z,-local.y).applyQuaternion(cq);
          const node=cannonCar.car.frameWorldPosition('misc_a'),p=cannonCar.car.body.translation();
          const nozzle=node??new Vector3(CANNON_DEFAULT_NOZZLE.x,CANNON_DEFAULT_NOZZLE.z,-CANNON_DEFAULT_NOZZLE.y).applyQuaternion(cq).add(new Vector3(p.x,p.y,p.z));
          const v=cannonCar.car.body.linvel(),w=cannonCar.car.body.angvel();
          const e=cannonEmission({direction:{x:dir.x,y:-dir.z,z:dir.y},nozzle:{x:nozzle.x,y:-nozzle.z,z:nozzle.y},fromNode:!!node,carPosition:{x:p.x,y:-p.z,z:p.y},moveSpeed:{x:v.x/50,y:-v.z/50,z:v.y/50},turnSpeed:{x:w.x/50,y:-w.z/50,z:w.y/50},timeStep:50/30,swat,randomInt:Math.floor(Math.random()*65536)});
          waterCannon.newInput(cannonCar.car.body.handle+1,elapsed*1000,e.start,e.end);
         }
        }
        // CWaterCannon::Update_OncePerFrame and FireTruckControl's new section run once per game frame at the frame
        // limiter's 30 fps with CTimer's 50/30 step: each of the 32 sections lives ~1 s, as native.
        if(waterCannon.id&&cannonFrameDue){
         const push=waterCannon.update(elapsed*1000,50/30,cannonFrame,0,point=>weapons.fires.extinguishPointWithWater(point,2,.5,1/30));
         if(push)pedestrians?.waterCannonPush(waterCannon.sections());
        }
        // FireTruckControl for the fire engines answering fires: the AI's aim, and the cannon on every frame (only the
        // player's waits for the car gun).
        for(const {car,aim} of emergency?.cannons()??[]){
         car.setCannon(aim.yaw);
         if(!cannonFrameDue)continue;
         let cannon=npcCannons.get(car);if(!cannon){cannon=new WaterCannon();npcCannons.set(car,cannon);}
         const q=car.car.body.rotation(),cq=new Quaternion(q.x,q.y,q.z,q.w),local=cannonDirection(aim),dir=new Vector3(local.x,local.z,-local.y).applyQuaternion(cq);
         const node=car.car.frameWorldPosition('misc_a'),p=car.car.body.translation();
         const nozzle=node??new Vector3(CANNON_DEFAULT_NOZZLE.x,CANNON_DEFAULT_NOZZLE.z,-CANNON_DEFAULT_NOZZLE.y).applyQuaternion(cq).add(new Vector3(p.x,p.y,p.z));
         const v=car.car.body.linvel(),w=car.car.body.angvel();
         const e=cannonEmission({direction:{x:dir.x,y:-dir.z,z:dir.y},nozzle:{x:nozzle.x,y:-nozzle.z,z:nozzle.y},fromNode:!!node,carPosition:{x:p.x,y:-p.z,z:p.y},moveSpeed:{x:v.x/50,y:-v.z/50,z:v.y/50},turnSpeed:{x:w.x/50,y:-w.z/50,z:w.y/50},timeStep:50/30,swat:false,randomInt:Math.floor(Math.random()*65536)});
         cannon.newInput(car.car.body.handle+1,elapsed*1000,e.start,e.end);
        }
        {let index=1;for(const [car,cannon] of npcCannons){
         if(cannonFrameDue&&cannon.id){const push=cannon.update(elapsed*1000,50/30,cannonFrame,index,point=>weapons.fires.extinguishPointWithWater(point,2,.5,1/30));if(push)pedestrians?.waterCannonPush(cannon.sections());}
         if(!cannon.id&&(car.disposed||!emergency?.covers(car)))npcCannons.delete(car);
         index++;
        }}
        if(cannonFrameDue)cannonFrame++;
        // CAEWaterCannonAudioEntity::Service: the jet's voices ride its last section, the splash pair the point the
        // jet last landed on (CWaterCannon::Update's SetSplashInfo).
        {const cannonAudio=sound.nativeEngine?.waterCannon;
         if(cannonAudio){
          const live=waterCannon.id?waterCannon.sections():[];
          const tip=live.length?live[live.length-1]:undefined;
          if(tip){
           // CWaterCannon::Update splashes where the jet's line first hits the world; the tip's own drop onto the
           // ground under it stands in for that test, which the browser's cannon does not run.
           const ray=sim.world.castRay(new RAPIER.Ray({x:tip.point.x,y:tip.point.z+2,z:-tip.point.y},{x:0,y:-1,z:0}),6,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
           if(ray)cannonAudio.setSplash({x:tip.point.x,y:tip.point.y,z:tip.point.z+2-ray.timeOfImpact},Math.hypot(tip.speed.x,tip.speed.y,tip.speed.z));
           else cannonAudio.clearSplash();}
          else cannonAudio.clearSplash();
          cannonAudio.service(tip?{x:tip.point.x,y:tip.point.y,z:tip.point.z}:undefined);
         }}
        if(fleet?.occupiedBoat)weapons.fireBoatFixedGuns(fleet.occupiedBoat,input.down('ControlLeft')||input.down('ControlRight')||input.down('MouseFire'),render.glance==='none',carGunOff);
        // SET_PLAYER_CAN_DO_DRIVE_BY off leaves the boat's helmsman no drive-by weapon, as it does a car's driver.
        if(fleet?.occupiedBoat&&driveByAllowed&&!carGunOff&&!law.arrested&&!weapons.stealth){
         const drivebyTrigger=drivebyPulled();
         if(drivebyTrigger){const direction=render.camera.getWorldDirection(scratchAim);weapons.fireDrivebyBoat(fleet.occupiedBoat,{origin:render.camera.position,direction});}
        }

        // A rider's drive-by: ahead of the bike (eDrivebyStyle FIXED_FWD) unless VEHICLE_LOOKLEFT or LOOKRIGHT (Q, E)
        // is held, which shoots out of that side (CVehicle::DoDriveByShootings is unreversed; the styles are its own).
        let bikeDriveBy:import('./simulation/nativeBikeDriveBy').BikeDriveByInput|undefined;
        if(fleet?.occupiedBike){
         const bike=fleet.occupiedBike,permitted=!bikeMount.active&&driveByAllowed&&!carGunOff&&!law.arrested&&!weapons.stealth,drivebyTrigger=permitted&&drivebyPulled(),look=driveByLook,inv=weapons.inventory;
         if(driveByAllowed)inv.prepareDriveBy(gameTimeMs,!!drivebyTrigger);const ammo=inv.ammo.get(inv.selected);
         bikeDriveBy={enabled:driveByAllowed&&DRIVER_DRIVEBY_WEAPONS.includes(inv.selected),fire:drivebyTrigger?1:0,left:look==='left',right:look==='right',ammo:ammo?ammo.clip+ammo.reserve:0,bicycle:BMX_MODELS.has(bike.modelId)};
        }
        const rocket=input.consume('KeyB')||input.down('KeyB');
        // The guns and the ordnance are separate buttons with separate clocks: both can fire together.
        if(fleet?.controlledPlane&&!carGunOff&&(!fleet.remoteVehicle||mission?.remote.detonateDisabled)){if(firing||input.down('ControlLeft')||input.down('ControlRight'))weapons.fireAircraft(fleet.controlledPlane,false);if(rocket)weapons.fireAircraft(fleet.controlledPlane,true);}
        const tTraffic=performance.now();
        guard('phones.step',()=>{for(const [key,phone] of phones){
         const view=key==='player'?render.nativeCharacter:(key as Pedestrian).view;
         if(key!=='player'&&!pedestrians?.hasPed(key as Pedestrian)){phones.delete(key);continue;}
         phone.step(view);if(!phone.active&&key!=='player')phones.delete(key);
        }});
        weaveSamples=roadHazardSamples=pedTrafficSamples=undefined;
        // CWorld::Process distributes queued global events before the next entity update.
        guard('vehicleIgnition',deliverVehicleIgnitions);
        guard('traffic.beforeStep',()=>traffic?.beforeStep(step,gameTimeMs,gameFrameCounter));
        guard('scriptCars.step',()=>{if(gameFrameDue)stepDriveScans();scriptCars.step(step,sim.player.position,gameTimeMs);if(mission)scriptCars.pathAreas(sim.player.position);});
        guard('searchlights',()=>{searchlightBeams=mission?mission.stepSearchlights(step*30,searchlightLineOfSight):[];});guard('police.beforeStep',()=>police?.beforeStep(step,worldCar?.occupied&&!worldCar.disposed?worldCar:undefined,gameTimeMs,playerPassenger?.car));guard('emergency.update',()=>emergency?.update(step));guard('driveby.beforeStep',()=>driveby?.beforeStep(step,worldCar?.occupied?worldCar:undefined));
        guard('groupDriveBys',()=>groupThreatDriveBys(step));
        guard('riderThreats',riderThreatDriveBys);
        guard('scriptDriveBys',()=>{
          const data=weapons.native;
          if(data)for(const rider of scriptRiders)if(rider.driveBy&&!rider.gone&&rider.health>0&&!rider.car.wrecked){
           const info=scriptRiderWeaponInfo(rider);
           if(info?.fire!=='instant'){rider.driveBy=undefined;rider.groupDriveBy=undefined;continue;}
           const task=rider.driveBy;
           stepScriptDriveBy(task,rider.car,info,nativeWeaponReloadMs(data,info)/1000,step,scriptDriveByWorld,rider,rider.weapon);
           if(task.finished&&rider.driveBy===task)rider.driveBy=undefined;
          }
          const gun=driveby?.gun;
          const car=carEntry.car;
          if(gun&&carEntry.seated&&car&&!car.wrecked)for(const p of carEntry.passengers)if(!p.diedInSeat&&p.driveBy){
           const ped=p.keep as Pedestrian|undefined;
           stepScriptDriveBy(p.driveBy,car,gun.info,gun.reloadSeconds,step,scriptDriveByWorld,{
            ...ped,follow:p.follow,accuracy:ped?.gunAccuracy,damageSource:ped,mountedPosition:()=>carEntry.livePassengerPosition(car,p),
           });
          }});
        frameProfile.stepTraffic+=performance.now()-tTraffic;const tPeds=performance.now();
        guard('pedestrians.beforeStep',()=>pedestrians?.beforeStep(step,fleet?.cars??[]));
        frameProfile.stepPeds+=performance.now()-tPeds;
        // CPhysical::ApplyCollision and CEventVehicleCollision for cars striking CJ on foot.
        if(onFoot)for(const hit of carsStrikePlayer(sim,[...(fleet?.cars??[]),...(fleet?.trains??[])],{excluded:carEntry.active?carEntry.car:undefined,
          fistWeapon:()=>([WEAPON.unarmed,WEAPON.brassKnuckle,WEAPON.golfClub,WEAPON.knife] as number[]).includes(weapons.inventory.selected),
          // CTaskSimpleShakeFist: ANIM_ID_FUCKU from the default group.
          shakeFist:()=>{const view=render.nativeCharacter;if(view&&!view.reactionName&&view.hasReaction('fucku'))view.playReaction('fucku');}})){playerCarHits.contacts++;if(hit.hurt){playerCarHits.hurt++;playerCarHits.hurtBy=hit.response.event.kind;}playerCarHits.last=hit.response.event.kind;}
        applyPlayerDamageEvents();
        const controlsOff=playerControlsDisabled();
        const gettingHit=render.nativeCharacter?.gettingHit;
        const axes = weapons.stealth||entryBusy||controlsOff||gettingHit?{x:0,y:0}:input.axes();
        const steerX='forward' in axes?input.vehicleSteering():0;
        const steerAxes=axes.x===steerX?axes:{...axes,x:steerX};
        let jumpPressed=input.consume('Space')&&!law.arrested&&!weapons.stealth&&!entryBusy&&!controlsOff&&!padSwitchedOff('jump')&&!playerDown&&!gettingHit&&sim.knockdown===0;
        // CTaskSimplePlayerOnFoot::PlayerControlDucked (reversed): sprint, a jump press or an exit-vehicle press stands a
        // crouched CJ up (ClearTaskDuckSecondary). Only the ducked control runs that frame, so the press does not also jump.
        if(sim.player.crouched&&sim.player.grounded&&!law.arrested&&!controlsOff&&
           (jumpPressed||exitJustDown||input.down('ShiftLeft')||input.down('ShiftRight'))){
         if(!duck.rolling)sim.setCrouched(false);
         jumpPressed=false;
        }
        // CTaskSimplePlayerOnFoot::ProcessPlayerWeapon: the fire button without the target button starts CTaskSimpleUseGun too.
        // With a gun not aimed with the arm, ProcessPed moves CJ through PlayerControlZeldaWeapon (the GunMove strafe) and turns
        // him to the follow camera's heading (m_fAimingRotation) for as long as that task runs; with the button up, a push on
        // the stick past 50 ends it (END_NOW). No use-gun task starts while sprinting.
        {const info=weapons.inventory.info();
         if(!onFoot||weapons.aiming||render.firstPerson||sim.jetPack||sim.player.swimming||sim.climbing||playerDown||sim.player.health<=0||law.arrested||!info||(info.fire!=='instant'&&info.fire!=='area')||info.flags&(WEAPON_FLAG.aimWithArm|WEAPON_FLAG.firstPerson))hipGun=undefined;
         else if(firing&&!render.nativeCharacter?.sprinting)hipGun=weapons.inventory.selected;
         // With the button up the task runs on only through the fire clip (FinishGunAnimCB, then StartAnim with no command
         // left finishes it): once the shot's interval and any reload are over, CJ lets the gun down.
         else if(hipGun!==weapons.inventory.selected||Math.hypot(axes.x,axes.y)>50/128||weapons.inventory.cooldown<=0&&!weapons.inventory.reloading)hipGun=undefined;}
        // Hip-fire in the follow camera sets only m_fAimingRotation (TaskSimplePlayerOnFoot.cpp:505-507): CJ turns to it at
        // his heading change rate, where the aim camera turns him at once.
        // The target button turns CJ to the camera only for a weapon it aims (MODE_AIMWEAPON) and the standing fight
        // stance: with a thrown or used weapon, or a melee one ducked, PlayerControlZelda and PlayerControlDucked steer
        // him by the stick (TaskSimplePlayerOnFoot.cpp:615-619, 893-903).
        // PlayerControlZelda jumps only while the target button is up; PlayerControlZeldaWeapon, which moves CJ while a
        // hip-fired rifle's use-gun task runs, never does.
        const sprintPressedLeft=input.consume('ShiftLeft'),sprintPressedRight=input.consume('ShiftRight');
        let controls:import('./simulation/Simulation').Controls = { ...axes, jetPack:!!sim.jetPack, jetPackInput:sim.jetPack?{accelerate:input.down('Space')&&!controlsOff&&!law.arrested,brake:(input.down('ShiftLeft')||input.down('ShiftRight'))&&!controlsOff&&!law.arrested}:undefined, cameraYaw: render.yaw, cameraPitch: Math.asin(Math.max(-1,Math.min(1,render.camera.getWorldDirection(fogReductionForward).y))), walk:walkHeld(), sprint: !controlsOff&&(input.down('ShiftLeft') || input.down('ShiftRight')),sprintJustPressed:!controlsOff&&(sprintPressedLeft||sprintPressedRight),playerSprintDisabled:playerSprintDisabled(),sprintDisabled:playerSprintDisabled()||!!((weapons.inventory.info()?.flags??0)&WEAPON_FLAG.heavy)||aimOverridesSprint&&weapons.aiming, jump: jumpPressed&&!input.down('MouseAim')&&hipGun===undefined&&!((weapons.inventory.info()?.flags??0)&WEAPON_FLAG.heavy),jumpHeld:input.down('Space')&&!controlsOff&&!law.arrested&&!padSwitchedOff('jump'),
          // The touch settings' Auto climb (the port's MOB_ATC, on by default): its check is the pad's left stick pushed
          // forward past half (LeftStickY under -64), the touch stick or a played pad's.
          autoClimb:touchScreen&&touchSettings.autoClimb&&!controlsOff&&!law.arrested&&(input.stick?.y??0)>64/128,exitVehicle:input.vehicleButtonHeld&&!controlsOff&&!law.arrested&&!padSwitchedOff('enterCar'),parachute:weapons.parachute,facing:weapons.stealth?sim.player.heading:targetFacing??(hipGun!==undefined?turnToward(sim.player.heading,render.yaw+Math.PI,step):undefined),
          pedBodies:pedestrians?.bodyHandles,
          meleeFacing:canFireOnFoot&&!controlsOff&&!gettingHit?weapons.meleeFacing(aimAssistHandle):undefined };
        // The renderer also uses fixed transforms for attached and fly-by cameras. SetRealMoveAnim's
        // 0.7 sprint override belongs only to the active native MODE_FIXED, including a stunt camera.
        controls.cameraMode=render.fixedCamera?.nativeMode;
        // CTaskSimpleSwim player states: Space surfaces, attack dives, sprint selects the crawl while there is energy for
        // it (ControlButtonSprint's HandleSprintEnergy fails once spent, as the on-foot sprint does).
        if(onFoot&&sim.player.health>0&&!law.arrested&&!carEntry.active){
          const splash=updatePlayerSwim(sim.player,{moveMag:Math.max(0,axes.y),sprint:sim.previewPlayerSprint(step,controls,SPRINT_MODE.water).factor>=1,jump:jumpPressed,dive:key||mouseFires&&mouse||click,underwaterStroke:render.nativeCharacter?.swimUnderAssociation(),lungCapacity:sim.playerLungCapacity(),drownsInWater:sim.playerDrownsInWater},swimWater,step,carEntry.clips.peek('swim','Swim_Dive_Under')?.duration);
          // Ground-only sprint filters below must not overwrite the swim task's physical pad input.
          if(sim.player.swimming)controls={...controls,sprintInput:controls.sprint};
          // CEventDamage::AffectsPed turns WEAPON_DROWNING away from a ped that does not drown.
          if(splash.damage>0&&sim.playerDrownsInWater)sim.damagePlayer(splash.damage,true,{weapon:WEAPON.drowning});
          // ProcessSwimAnims trains moving surface swimmers and underwater swimmers, once a game frame.
          if(gameFrameDue&&sim.player.health>0&&swimTrainingActive(sim.player.swimming,sim.player.swimBlend,sim.player.swimState))statReactions?.swimming(50/30,sim.player.swimState===SWIM.underwaterSprinting,sim.player.swimState===SWIM.sprinting);
          controls={...controls,swimWater,jump:sim.player.swimming?false:controls.jump};
          swimJumpoutSeconds=sim.player.swimming&&sim.player.swimState===SWIM.backToSurface?(swimJumpoutSeconds??0)+step:undefined;
        }
        // A dead CJ's body keeps its buoyancy (CPed::ProcessBuoyancy): the sim floats it on this surface.
        else if(onFoot&&sim.player.health<=0)controls={...controls,swimWater};else if(sim.player.swimming)stopPlayerSwim(sim.player);
        if(carEntry.active&&sim.player.swimming)carEntry.cancel();
        if(carEntry.phase==='approach')controls=carEntry.approach(step,controls,{x:axes.x,y:axes.y,quit:controls.jump||firing});
        // The walk up to a bike the enter button chose from further off than the boarding reach, as the go-to-door
        // part of CTaskComplexEnterCar brings CJ to a car. Steering away, jumping or firing gives it up.
        if(bikeApproach){
          const move=onFoot&&!carEntry.active&&sim.knockdown===0&&sim.player.health>0&&!law.arrested&&!controls.jump&&!firing
            ?bikeApproach.step(step,sim.player,{x:axes.x,y:axes.y,cameraYaw:controls.cameraYaw}):undefined;
          if(move)controls={...controls,...move,sprint:false,jump:false,facing:undefined};
          else bikeApproach=undefined;
        }
        if(carEntry.active&&(sim.player.health<=0||law.arrested&&!carEntry.seated))carEntry.abandon();
        for(const pl of fleet?.planes??[])if(pl.entry&&playerOutOfAction())pl.cancelEntry();
        const entryMotion=carEntry.step(step,{pedal:input.down('KeyW')||input.down('KeyS'),moving:Math.hypot(axes.x,axes.y)>0||input.down('MouseAim'),steer:{x:axes.x,y:axes.y,cameraYaw:controls.cameraYaw},fire:firing});
        carEntry.stepPassengers(step);
        surfaceSprintBlocked=false;
        if(importedScene&&sim.player.grounded&&lastGround){
          surfaceSprintBlocked=surfaceBlocksSprint(surfaceSprint,lastGround?.material);
          if(controls.jump&&steepSlopeRefusesJump(surfaceSteep,lastGround?.material,{x:Math.sin(sim.player.heading),z:Math.cos(sim.player.heading)},lastGround?.normal))controls.jump=false;
          if(surfaceSprintBlocked){controls.sprint=false;controls.sprintDisabled=true;}
        }
        // PlayerControlZelda: m_bPlayerSprintDisabled (DISABLE_PLAYER_SPRINT, and the goggles going on or off) turns the
        // sprint button into a run.
        if(playerSprintDisabled()){controls.sprint=false;controls.sprintDisabled=true;}
        if(aimOverridesSprint&&weapons.aiming){controls.sprint=false;controls.sprintDisabled=true;}
        // CTaskComplexGotoDoorAndOpen under CTaskSimpleUninterruptable: a walk-in entrance walks CJ 4 units on, out of the pad's hands.
        const walkIn=entryExits?.active?.walk;
        let scriptedSlide:Extract<import('./simulation/playerScriptTasks').PlayerTaskControl,{kind:'slide'}>|undefined;
        if(walkIn&&onFoot){const p=sim.player.position,dx=walkIn[0]-p.x,dz=-walkIn[1]-p.z;controls={...controls,x:0,y:Math.hypot(dx,dz)>.5?-1:0,cameraYaw:Math.atan2(dx,dz),walk:true,sprint:false,jump:false,facing:undefined};}
        // A warp with no walk-in (UNKNOWN_PAIRING, FOOD_DATE_FLAG) sets bPlayerOnInteriorTransition, one of
        // DisablePlayerControls' reasons, and on foot adds CTaskSimpleUninterruptable: CJ stands still through the fade.
        else if(entryExits?.active&&onFoot&&entryExits.active.freeze!==false)controls={...controls,x:0,y:0,walk:false,sprint:false,jump:false,facing:undefined};
        // physicalFlags.bDontApplySpeed: a player the script froze does not move on the pad.
        else if(onFoot&&sim.playerFrozen){
         // bDontApplySpeed holds the physical body; its task/animation sequence still progresses (POOL2's cue).
         if(playerTasks.active&&sim.player.health>0)playerTasks.step(step,playerTaskBody());
         controls={...controls,x:0,y:0,walk:false,sprint:false,jump:false,facing:undefined};
        }
        // A task the script gave CJ's ped speaks for the pad while it runs on foot; getting into or out of a car, CarEntry
        // moves him, and the task is stepped below.
        else if(onFoot&&playerTasks.active&&sim.player.health>0){
         const task=playerTasks.step(step,playerTaskBody());
         if(task?.kind==='move')controls={...controls,x:0,y:-1,cameraYaw:task.yaw,walk:task.walk,sprint:task.sprint,jump:false,facing:undefined};
         else if(task?.kind==='jump')controls={...controls,x:0,y:0,walk:false,sprint:false,jump:task.launch||sim.climbing&&controls.jump,forceClimb:task.forceClimb,facing:undefined};
         else if(task){
          controls={...controls,x:0,y:0,walk:false,sprint:false,jump:false,facing:task.facing};
          if(task.kind==='slide')scriptedSlide=task;
         }
        }
        if(!onFoot&&playerTasks.active&&sim.player.health>0)playerTasks.step(step,playerTaskBody());
        if(!sim.player.swimming)controls=nativeWeaponMovement(controls,weapons.native,weapons.inventory.selected,weapons.aiming);
        // CTaskSimpleUseGun moves an aimed gun's holder on the GunMove clips at the skill row's move speed. The spray can
        // and extinguisher are area-effect weapons without bAimWithArm, which CTaskSimplePlayerOnFoot::ProcessPed moves
        // through PlayerControlZeldaWeapon like the rifles.
        const aimedGun=weapons.aiming&&(['bullet','shotgun','rocket','guided','flame','spray','extinguisher'].includes(weapons.inventory.weapon.kind)||!!render.firstPerson)||hipGun!==undefined?weapons.inventory.info():undefined;
        if(aimedGun)controls={...controls,gunMove:{aimWithArm:!!(aimedGun.flags&WEAPON_FLAG.aimWithArm),moveAim:!!(aimedGun.flags&WEAPON_FLAG.moveAim),moveFire:!!(aimedGun.flags&WEAPON_FLAG.moveFire),firing:gunFiring&&!weapons.inventory.reloading,moveSpeed:aimedGun.moveSpeed}};
        // CTaskSimplePlayerOnFoot::ProcessPlayerWeapon: the target button with a melee weapon starts CTaskSimpleFight, whose
        // stance shuffles CJ about on the FightSh clips (PlayerControlFighter) instead of walking him.
        else if(weapons.aiming&&onFoot&&weapons.inventory.weapon.kind==='melee'&&!sim.player.crouched)controls={...controls,fightMove:true};
        // The fight task made by an untargeted press lives 2000 ms: a standing player (m_nMoveState below PEDMOVE_WALK)
        // is under PlayerControlFighter for that long; a push of the stick is PlayerControlZelda as usual. A chainsaw's
        // FIGHTIDLE counts as moving, so it never holds him.
        else if(onFoot&&weapons.inventory.weapon.kind==='melee'&&weapons.inventory.weapon.id!==9&&!sim.player.crouched&&weapons.fightStance&&controls.x===0&&controls.y===0)controls={...controls,fightMove:true};
        // CTaskSimplePlayerOnFoot::PlayerControlDucked feeds CTaskSimpleDuck::ControlDuckMove: aiming a gun walks forward and
        // back on the stick and rolls on a sideways push; otherwise CJ turns to the stick and crouch-walks forward.
        if(sim.player.crouched&&sim.player.grounded&&onFoot&&!sim.player.swimming&&sim.player.health>0){
          // The pad's walk axis is negative forward; the key axes are positive forward.
          const move=playerDuckMove(controls.x,-controls.y,weapons.aiming&&weapons.inventory.weapon.kind!=='melee');
          duck.control(move.x,move.y,step*50);
          // CTaskSimpleUseGun::SetMoveAnim, ducked, with its last command FIRE, FIREBURST or RELOAD: ForceStopMove.
          // The fire button alone starts the use-gun task too, so a hip-fired gun stops the crouch-walk the same way.
          {const fire=weapons.inventory.info()?.fire,gun=fire==='instant'||fire==='area';
           if(weapons.aiming&&weapons.inventory.weapon.kind!=='melee'&&(gunFiring||weapons.inventory.reloading)||!weapons.aiming&&gun&&gunFiring)duck.forceStopMove();}
          controls={...controls,duck:{clip:duck.clip,speed:duck.speed}};
        }else duck.reset();
        // The player's vehicle controls: the car-gun button, the look keys and a fresh horn press.
        {const horn=input.down('CapsLock')||input.down('KeyH'),looking=input.down('KeyQ')||input.down('KeyE')||input.down('MouseMiddle');
         // The car-gun stick (GetCarGunLeftRight / GetCarGunUpDown) on the PC's special-control keys, numpad 4/6 and 8/2.
         // A touch screen's Hydraulics button, dragged, is the stick itself, as far as the finger pushes it.
         const gun=input.carGunStick,stick=gun?{leftRight:Math.round(gun.x*128),upDown:Math.round(gun.y*128)}:{leftRight:(Number(input.down('Numpad6'))-Number(input.down('Numpad4')))*128,upDown:(Number(input.down('Numpad2'))-Number(input.down('Numpad8')))*128};
         // GetHydraulicJump reads ShockButtonR, TOGGLE_SUBMISSIONS in a car: the '2' key and numpad plus.
         const hovercraftStick=fleet?.occupied?.modelId===539?input.activeStick:undefined;
         const steerUpDown=Number(input.down('ArrowDown'))-Number(input.down('ArrowUp'));
         carPad={carGun:input.down('ControlLeft')||input.down('ControlRight')||input.down('MouseFire'),looking,hornJustDown:horn&&!hornHeldLast,stick,hydraulicJump:input.down('Digit2')||input.down('NumpadAdd'),
          // VEHICLE_STEERUP / STEERDOWN are the arrow keys on the PC; GetAccelerate is W (the port's arrows also drive).
          steerUpDown,accelerate:input.down('KeyW'),hovercraft:fleet?.occupied?.modelId===539?{
           pitch:hovercraftStick?-(input.stickFromPad?hovercraftStick.y:stickSteering(hovercraftStick.y)):steerUpDown,
           gas:input.down('KeyW')?255:0,brake:input.down('KeyS')?255:0}:undefined};hornHeldLast=horn;}
        {const pressed=carPad.carGun&&!playerControlsDisabled(),fresh=pressed&&!remoteGunWasDown;remoteGunWasDown=pressed;
         if(fleet?.remoteVehicle&&fresh)mission?.detonateRemote();
         const bandit=fleet?.remoteVehicle;
         if(bandit&&isScriptCar(bandit)&&bandit.modelId===441&&!mission?.remote.contactDetonateDisabled&&
          (bandit.drowning||fleet!.remoteBanditTouchesWheels(car=>traffic?.isOnRails(car)??false)))mission?.detonateRemote(true);
        }

        // CObject::ProcessControl once a 30 fps game frame: the exploded props' roll and loose props settling static again.
        for(explodedClock+=step;explodedClock>=1/30;explodedClock-=1/30){hideExplodedProps();importedScene?.settleMoving();}
        // CTrain::ProcessControl: every carriage to its place on the rails, the bodies following in this step.
        fleet?.stepTrains(step*50,gameTimeMs,cityUnlocked());
        // Sample once per physics step after vehicle events, including a remote detonation.
        const vehicleControlsOff=playerControlsDisabled(),brakeHeld=!vehicleControlsOff&&input.down('Space');
        for(const car of fleet?.cars??[]){car.wetRoads=weatherStarted?weather.wetRoads:0;car.propFor??=scenePropFor;car.firstPersonCamera=!!render.firstPerson;car.widescreenOn=mission?.runtime.game.widescreenOn??false;
          car.onIgnition??=queueVehicleIgnition;
          if(car.modelId===530){car.forkObjectFor??=forkObjectFor;car.isForkObjectCollider??=isForkObjectCollider;}
          const scriptDriver=car.scriptArrestedDriver;
          if(scriptDriver&&(!scriptDriver.arrested||scriptDriver.health<=0||scriptDriver.gone))car.scriptArrestedDriver=undefined;
          car.arrestedDriver=car.occupied&&law.arrested||!!car.scriptArrestedDriver;
          car.controlsDisabled=car.arrestedDriver||vehicleControlsOff||!!fleet?.remoteVehicle&&fleet.remoteVehicle!==car;car.pad=car.controlled&&!car.controlsDisabled?carPad:NO_CAR_PAD;
          // ProcessControlInputs' automaticallyHandBrake: the exit button held, except during a jump-out.
          car.exitHeld=car.occupied&&carEntry.phase!=='jumpOut'&&input.vehicleButtonHeld&&!padSwitchedOff('enterCar')&&!car.controlsDisabled;
          car.beforeStep(step,steerAxes,brakeHeld&&!car.controlsDisabled,importedScene?.sources);}
        // CTrailer, once every car has its controls: a towed trailer's link (CAutomobile::ProcessControl, the tractor
        // having gone first) and a free one's look for a tow bar at its hitch (ProcessAI's ScanForTowLink).
        for(const car of fleet?.cars??[])if(car.isTrailer){if(car.towingVehicle)car.stepTowLink(step);else car.scanForTowLink(fleet!.cars);}
        // Even on the ground a plane reads the brake. Only the player's aircraft
        // gets the pad, so jumping on foot cannot slow a scripted taxi or landing.
        const controlledPlane=vehicleControlsOff?undefined:fleet?.controlledPlane;
        const planeControls=controlledPlane?input.aircraftControls(brakeHeld):NO_AIRCRAFT_PAD;
        for(const plane of fleet?.planes??[]){
         plane.movingPartPad=plane===controlledPlane?carPad.stick?.upDown??0:0;
         plane.beforeStep(step,plane===controlledPlane?planeControls:NO_AIRCRAFT_PAD,aircraftWheelLight);
        }
        for(const plane of fleet?.planes??[])if(plane.entry&&advancePlaneEntry(plane.entry,step)){const {phase,foot}=plane.entry;plane.entry=undefined;if(phase==='getin')plane.finishEnter();else plane.finishExit(foot);}
        const canDriveBoatOrBike=!vehicleControlsOff&&!remoteMode();
        const cycling=fleet?.occupiedBike&&!fleet.occupiedBike.motorbike?input.bicycleControls():undefined;
        const pedals=canDriveBoatOrBike&&(fleet?.occupiedBoat||fleet?.occupiedBike)?cycling?.pedals??input.vehiclePedals():undefined;
        const boatOrBikeInput=pedals?{throttle:pedals.accelerate-pedals.reverse,steer:steerAxes.x,brake:brakeHeld,pedals}:undefined;
        const acceleratePressed=input.consume('KeyW');
        for(const boat of fleet?.boats??[])boat.beforeStep(step,boat.occupied?boatOrBikeInput:undefined,render.camera.position);
        // ProcessDrivingAnims in a boat: the DRIVE_BOAT set, or a car's in a boat its driver sits in, steering and looking back.
        {const boat=fleet?.occupiedBoat;if(boat)boat.driving.step(step,{steer:boat.steerAngle,reversing:boat.gasPedal<0&&!(boat.modelFlags&MODEL_FLAG.low),idleFull:true,ride:boatRideAnims(boat,carEntry.drivingSkill),duration:name=>carEntry.clips.ped(name)?.duration});}
        const bikeMotion=bikeMount.step(step,law.arrested);
        // While the rider waits or gets off, the bike only brakes.
        // DisablePlayerControls: no hop (CBmx refuses the press and drops the charge), gas off and the brakes on, as
        // CAutomobile::ProcessControlInputs does for the quad.
        for(const bike of fleet?.bikes??[]){
         bike.wetRoads=weatherStarted?weather.wetRoads:0;
         if(!bike.occupied||bike.scriptDriven){bike.beforeStep(step,bike.autopilotInput(),importedScene?.sources);continue;}
         const held=!boatOrBikeInput||bikeMount.active&&bikeMount.bike===bike;
         // INTRO's bicycle help names Accelerate. Its digital buttons also feed the sprint controller, including
         // Cross and touch Gas which both emit KeyW. Shift remains an alternate way to pedal on a keyboard.
         const pedalHeld=!bike.motorbike&&input.down('KeyW');
         const pedalPressed=!bike.motorbike&&acceleratePressed;
         bike.beforeStep(step,held?{throttle:0,steer:0,brake:true,disabled:!canDriveBoatOrBike,driveBy:bikeDriveBy}
          :{...boatOrBikeInput,leanForward:cycling?.lean,hop:carPad.carGun,sprint:controls.sprint||pedalHeld,sprintJustPressed:controls.sprintJustPressed||pedalPressed,sprintDisabled:controls.playerSprintDisabled,driveBy:bikeDriveBy},importedScene?.sources);
        }
        // CBmx::ProcessAI calls cycling immediately after its player pedal/boost decision. Preserve that frame's
        // gas and pre-integration velocity, and native 30-Hz counter scheduling shared by other training tasks.
        if(gameFrameDue&&cyclingTraining&&mission){
         const bike=fleet?.occupiedBike,frame=bike?.playerCyclingFrame;
         if(bike&&frame){const contacts=bike.wheelContacts(),game=mission.runtime.game;
          const result=cyclingTraining.step(50/30,{...frame,contactWheels:bikeContactPointCount(contacts.front,contacts.rear),skill:progression.cyclingSkill},game.stats,game.showUpdateStats);
          for(const message of result.messages)displayStatUpdate(message.increase,message.stat,message.value);
         }
        }
        const tPlayer=performance.now();
        const riding=remoteMode()||!!(worldCar?.occupied||fleet?.occupiedPlane||fleet?.occupiedBoat||fleet?.occupiedBike||carEntry.pinned||bikeMount.pinned||playerPassenger||playerAttached);
        // A ride or entry sequence ending leaves CJ standing: neither move blend ratio carries over from before it.
        // The car clips blend over every other full-body clip as the ride starts: a hit, a fist-shake or a script clip
        // playing then does not freeze through the ride and come back after it.
        // An exit that hands CJ the vehicle's move speed keeps it.
        if(wasRiding!==riding){wasRiding=riding;sim.player.moveBlend=0;if(riding||!sim.exitCarriesSpeed){sim.player.speed=0;sim.player.jumpMomentum={x:0,z:0};sim.player.verticalSpeed=0;}sim.exitCarriesSpeed=false;if(!riding)sim.checkInAirAfterRide();sim.fall={minVz:0,falling:false};render.nativeCharacter?.resetLocomotion();if(riding&&!playerAttached&&sim.player.health>0)render.nativeCharacter?.clearReaction();}
        if(riding){
          const view=render.nativeCharacter,animation=playerTasks.animation;
          if(view&&animation!==undefined&&view.reactionName===animation)view.stepReaction(step);
          sim.stepRiding(step,BMX_MODELS.has(fleet?.occupiedBike?.modelId??-1),releaseRideForRecovery);
        }
        else if(carEntry.rolling||bikeMount.rolling){
          const rollMotion=sim.playerInAir?undefined:(carEntry.rolling?entryMotion:bikeMotion)??{x:0,z:0};
          sim.step(step,{...controls,x:0,y:0,jump:false,sprint:false,animationMotion:rollMotion,animationMotionSpace:'world'});
        }
        else {if(sim.climbing)render.nativeCharacter?.resetAirborne();// CTaskComplexFallAndGetUp and CTaskSimpleHitHead stand in for PlayerControlZelda: the stick that the sim ignores
          // under them does not drive the move clips' blend ratio either, so CJ gets up from standing.
          const held=sim.knockdown>0||sim.hitHead>0,stepped=held?{...controls,x:0,y:0,jump:false,sprint:false}:controls;
          // CTaskSimpleClimb's finish blends IDLE in at 1000 and zeroes the move ratio: the run or sprint from before the
          // jump does not carry over the ledge.
          if(sim.climbsFinished!==climbsSeen){climbsSeen=sim.climbsFinished;render.nativeCharacter?.resetLocomotion();}
          const hitShift=sim.player.grounded?render.nativeCharacter?.hitForwardShift(step):undefined;
          const strikeStep=!held&&sim.player.grounded&&!sim.climbing?render.nativeCharacter?.meleeForwardStep(step):undefined;
          const hitAttacker=render.nativeCharacter?.hitAttacker;
          const animated=sim.climbing?controls:render.nativeCharacter?.step(step, stepped, sim)??controls;
          let moved=(weapons.aiming||hipGun!==undefined)&&(controls.gunMove||controls.fightMove)&&!animated.animationMotion?controls:animated;
          if(strikeStep&&moved.animationMotionSpace!=='world'){
            const stride=moved.animationMotion;
            moved={...moved,animationMotionSpace:'actor',animationMotion:{x:(stride?.x??0)*strikeStep.strideWeight,z:(stride?.z??0)*strikeStep.strideWeight+strikeStep.forward}};
          }
          const stealthMotion=weapons.stealthMotion(step);
          if(stealthMotion)moved={...moved,x:0,y:0,sprint:false,jump:false,...stealthMotion};
          if(gettingHit){
            // CTaskSimpleBeHit::ProcessPed (0x620A20) updates the aiming rotation toward a frontal NPC attacker each frame.
            const attacker=hitAttacker===undefined?undefined:pedestrians?.pedPosition(hitAttacker)?.position;
            let facing:number|undefined;
            if(attacker){
              const dx=attacker.x-sim.player.position.x,dz=attacker.z-sim.player.position.z;
              if(dx||dz)facing=turnToward(sim.player.heading,Math.atan2(dx,dz),step);
            }
            moved={...moved,x:0,y:0,facing,meleeFacing:undefined,animationMotion:hitShift===undefined?undefined:{x:0,z:hitShift},animationMotionSpace:'actor',holdMove:true};
          }
          // CTaskSimpleSlideToCoord supplies the animation shift. The capsule resolves it against world collision.
          if(scriptedSlide)moved={...moved,facing:scriptedSlide.facing,meleeFacing:undefined,animationMotion:scriptedSlide.shift,animationMotionSpace:'world'};
          if(playerDive){
           const view=render.nativeCharacter;
           if(sim.player.health<=0||sim.knockdown<=0||sim.climbing||view?.reactionName&&view.reactionName!=='ev_dive')playerDive=undefined;
           else if(view?.reactionName==='ev_dive'){const from=playerDive.elapsed,to=Math.min(playerDive.duration,from+step);playerDive.elapsed=to;moved={...moved,reactionMotion:pedReactionMotion(view.reactionClipMotion('ev_dive',from,to),sim.player.heading)};}
          }
          sim.step(step,moved);}
        frameProfile.stepPlayer+=performance.now()-tPlayer;
        if(render.nativeCharacter?.duckRollDone)duck.rollFinished();
        kickSweptProps();releaseSortedOutCollisions();
        guard('pedestrians.afterStep',()=>pedestrians?.afterStep(nativeDayNightBalance(sim.timeMinutes)));
        // CWorld::Process: after the collisions, CVehicleRecording puts each played-back car on its recording.
        mission?.processCarRecordings(gameTimeMs);
        for(const car of fleet?.cars??[])car.afterStep(step);
        if(carDriveByShot&&carEntry.driveByShotReady){const direction=render.camera.getWorldDirection(scratchAim);weapons.fireDriveby(carDriveByShot.car,{origin:render.camera.position,direction},carDriveByShot.look);}
        // BreakManager_c::Update once per native frame at the PC frame limiter's 30 fps (APP_MAX_FPS).
        for(breakClock+=step;breakClock>=1/30;breakClock-=1/30)breakManager.update(50/30,worldFx.breakFx);
        // CGlass::Update and Render once per native frame at the PC frame limiter's 30 fps, CTimer's step 50/30: the
        // fall is scaled by it, the tumble is not.
        if(glass.panes.length||glassShown){
          glassShown=glass.panes.length>0;
          for(glassClock+=step;glassClock>=1/30;glassClock-=1/30)glass.update(50/30,gameTimeMs,(at,slow)=>{sound.nativeEngine?.collisions?.reportGlassCollisionEvent('hitGround',{x:at[0],y:at[1],z:at[2]});if(!slow)worldFx.glassLanding(at,1);});
          if(!glassTextured){const cracked=worldFx.texture('wincrack_32'),pool=render.lighting.sunTexture?.poolTexture;if(cracked&&pool){glassView.setTextures(pool,cracked);glassTextured=true;}}
          const f=render.camera.getWorldDirection(scratchAim),c=render.camera.position;
          glassView.update(glass,gameTimeMs,[f.x,-f.z,f.y],[c.x,-c.z,c.y]);
        }
        // CSpecialFX::Update's CMotionBlurStreaks::Update, then CEntity::PreRender's streaks for thrown grenades and
        // molotovs moving over 0.03 units a frame in 2D (a molotov only above water), once per 30 fps frame.
        for(streakClock+=step;streakClock>=1/30;streakClock-=1/30){
          streaks.update();
          const r=render.camera.matrixWorld.elements,right={x:r[0]*.07,y:r[1]*.07,z:r[2]*.07},level=render.lighting.water.levels;
          for(const p of weapons.projectiles){
            if((p.weapon!==16&&p.weapon!==18)||Math.hypot(p.velocity.x,p.velocity.z)<=.03*50)continue;
            const water=p.weapon===18?level?.level(p.position.x,-p.position.z,p.position.y):undefined;if(water!==undefined&&p.position.y<=water)continue;
            streaks.register(p.id+1,p.weapon===16?[100,100,100,255]:[255,160,100,255],{x:p.position.x-right.x,y:p.position.y-right.y,z:p.position.z-right.z},{x:p.position.x+right.x,y:p.position.y+right.y,z:p.position.z+right.z});
          }
        }
        // CSetPieces::Update, once per 30 fps frame: police ambushes where the player stands, by wanted level.
        for(setPieceClock+=step;setPieceClock>=1/30;setPieceClock-=1/30){
          if(!setPieces||!police||!pedestrians||render.lighting.area!==0)break;
          const p=sim.player.position,car=worldCar?.occupied?worldCar:fleet?.occupied,inVehicle=!!car||!!fleet?.occupiedPlane||!!fleet?.occupiedBike||!!fleet?.occupiedBoat;
          const v=car?car.car.body.linvel():{x:Math.sin(sim.player.heading)*sim.player.speed,z:Math.cos(sim.player.heading)*sim.player.speed};
          for(const request of setPieces.update(++setPieceFrame,{player:[p.x,-p.z,p.y+1],playerSpeed:[v.x/50,-v.z/50],wanted:law.level,inVehicle,timeMs:gameTimeMs}))void generateSetPiece(request);
        }
        // CBirds::Update from CGame::Process, once per frame.
        for(birdClock+=step;birdClock>=1/30;birdClock-=1/30){
          const c=render.camera.position,f=render.camera.getWorldDirection(scratchAim),level=render.lighting.water.levels;
          const waterLevel=(x:number,y:number)=>level?.level(x,y);
          birds.update({camera:[c.x,-c.z,c.y],forward:[f.x,-f.z,f.y],area:render.lighting.area,hour:Math.floor(sim.timeMinutes/60)%24,
            distanceToWater:cameraWater.distance,desert:nativeWeatherRegion(c.x,-c.z)===WEATHER_REGION.desert,waterLevel,
            lineOfSightClear:(a,b)=>{const from={x:a[0],y:a[2],z:-a[1]},d={x:b[0]-a[0],y:b[2]-a[2],z:-(b[1]-a[1])},l=Math.hypot(d.x,d.y,d.z)||1;
              return !sim.world.castRay(new RAPIER.Ray(from,{x:d.x/l,y:d.y/l,z:d.z/l}),l,true,RAPIER.QueryFilterFlags.ONLY_FIXED);}},++birdFrame,1/30);
        }
        // Once each: afterStep hands back a pending BlowUpCar, which a second call would lose.
        for(const boat of fleet?.boats??[])if(boat.afterStep())weapons.vehicleExplosion(boat.body.translation(),'boat',undefined,boat.explosionByPlayer);
        for(const bike of fleet?.bikes??[]){bike.propFor??=scenePropFor;if(bike.afterStep())weapons.vehicleExplosion(bike.body.translation(),'bike',undefined,bike.explosionByPlayer);}
        if(bikeDriveBy?.fire&&fleet?.occupiedBike?.riderDriveByShotReady){
         const direction=render.camera.getWorldDirection(scratchAim),look=bikeDriveBy.left?'left':bikeDriveBy.right?'right':'forward';
         weapons.fireDrivebyBike(fleet.occupiedBike,{origin:render.camera.position,direction},look);
        }
        carEntry.syncPlayer();
        // The first-person weapon camera (iOS 0x100213714) swings its horizontal angle toward the angle
        // SET_HEADING_FOR_ATTACHED_PLAYER set, while the player hangs from something: by the turn a frame (at 30 a
        // second here) the shorter way round, onto it once within one turn, and the turn is spent.
        // The attached camera's bump (iOS 0x100213ba4): each frame its horizontal and vertical angles move on by
        // sin(2 pi elapsed / 800 ms) x 0.1 of the bump, the bump decaying by 0.95 a timestep, until 600 ms are up.
        // The renderer's yaw is the horizontal angle + pi/2 and its pitch the vertical angle negated.
        if(playerAttached&&cameraBump){
         const b=cameraBump,s=Math.sin((gameTimeMs-b.startMs)/800*2*Math.PI)*.1,frames=step*30;
         render.yaw+=s*b.horizontal*frames;render.pitch-=s*b.vertical*frames;
         const decay=Math.pow(.95,50*step);b.horizontal*=decay;b.vertical*=decay;
         if(gameTimeMs>b.startMs+600)cameraBump=undefined;
        }
        if(playerAttached&&attachedHeadingSwing&&attachedHeadingSwing.step>0){
         const s=attachedHeadingSwing,turn=s.step*step*30,full=2*Math.PI;
         let d=(render.yaw-s.yaw)%full;if(d<0)d+=full;const other=full-d;
         if(d<turn||other<turn){render.yaw=s.yaw;s.step=0;}else render.yaw+=d>other?turn:-turn;
        }
        pinAttachedPlayer();
        for(const plane of fleet?.planes??[]){plane.onBurnExplosion??=at=>weapons.burningAircraftExplosion(at);if(plane.afterStep())weapons.vehicleExplosion(plane.body.translation(),'aircraft',()=>fleet?.planes.has(plane)?{...plane.body.translation()}:undefined,plane.explosionByPlayer);}
        if(stuntJumps){
         // Any vehicle but a boat, plane or helicopter: cars and bikes alike.
         const car=fleet?.occupied??(worldCar?.occupied?worldCar:undefined),bike=car?undefined:fleet?.occupiedBike;
         const body=car?.car.body??bike?.body,p=body?.translation(),v=body?.linvel();
         const water=p?render.lighting.water.levels?.level(p.x,-p.z,p.y):undefined,under=water!==undefined&&p!==undefined&&water>p.y;
         stuntJumps.update(step*1000,{driving:!!body&&sim.player.health>0&&!law.arrested,position:p?{x:p.x,y:-p.z,z:p.y}:{x:0,y:0,z:0},
          moveSpeed:v?{x:v.x/50,y:-v.z/50,z:v.y/50}:{x:0,y:0,z:0},collided:car?car.entitiesCollided:bike?bike.entitiesCollided():1,lost:car?car.wrecked||car.drowning||under:bike?bike.wrecked||under:false});
        }
        carEntry.drivingSkill=progression.drivingSkill;
        if(entryExits&&importedScene&&!interiorTransfer){
         const active=entryExits.active;
         if(active){
          const next=entryExits.finishStep(cameraFade.fading);
          if(next==='teleport')startInteriorTransfer(active);
          else if(next)cameraFade.fade(next.fade*1000,0,gameTimeMs,!!mission?.runtime.game.camera.ignoreFadingStuffForMusic);
         }else{
          const p=sim.player.position;
          // CPlayerPed::CanPlayerStartMission: in control, no attack task, alive. Vehicles are not teleported yet.
          // CPlayerPed::CanPlayerStartMission also wants GAME_STATE_PLAYING and no script-given primary task.
          const canStart=onFoot&&playerInControlForMission()&&!sim.climbing&&sim.player.grounded&&!weapons.aiming&&!sim.player.swimming&&gameLogic.state===0&&!playerTasks.active;
          entryExits.update({position:[p.x,-p.z,p.y+1],vehicle:onFoot?undefined:{type:'other',big:false},canStartMission:canStart},Math.floor(sim.timeMinutes/60)%24,playerControlsDisabled());
         }
        }
        // CPickup::Update: only a bribe can be taken from a vehicle, any vehicle (IsSphereTouchingVehicle); the rest need
        // the player on foot.
        // FindPlayerVehicle counts a passenger seat. CPickups::Update skips the player's pickups while he runs
        // CTaskComplexEnterCarAsDriver (the walk to the door included, and a bike's mount) or the mobile phone.
        const passenger=playerPassenger?.car,driven=worldCar?.occupied?worldCar:fleet?.occupied??(isScriptCar(passenger)?passenger:undefined),ridden=fleet?.occupiedBike??fleet?.occupiedBoat??fleet?.occupiedPlane??(passenger instanceof WorldPlane||isScriptBike(passenger)?passenger:undefined);
        const pickupsBusy=loadingCheckpoint()||carEntry.entering||!!bikeApproach||bikeMount.entering||!!phones.get('player')?.active;
        pickups.step(step,driven?(point,radius)=>driven.sphereTouches(point,radius):ridden?(point,radius)=>!!ridden.assets.collision&&sphereTouchingVehicle(ridden.body,ridden.assets.collision.bounds,point,radius):undefined,gameFrameCounter,!pickupsBusy);
        if(!loadingCheckpoint())progression.tick(step);
        const onFootDrops=!worldCar?.occupied&&!fleet?.occupiedPlane&&!fleet?.occupiedBoat&&!fleet?.occupiedBike&&!playerPassenger&&!pickupsBusy&&!carEntry.active&&!bikeMount.active;
        const cash=moneyDrops.step(step,{position:sim.player.position,alive:sim.player.health>0,onFoot:onFootDrops});
        if(cash){sim.money+=cash;sound.frontend(AE_FRONTEND.pickupMoney);}
        // A dead ped's gun is a PICKUP_ONCE_TIMEOUT pickup: CPickup::Update's weapon rules apply (stand on it over
        // another loaded weapon of the slot, ammo into an exchangeable slot, the collect press takes it).
        drops.step(step,{position:sim.player.position,alive:sim.player.health>0,onFoot:onFootDrops},(weapon,drop)=>{
         const gate={ammo:drop.rounds,empty:drop.empty,helpShown:drop.helpShown},verdict=pickups.gateWeapon(weapon,gate,text=>hud.help(text));
         drop.rounds=gate.ammo;drop.empty=gate.empty;drop.helpShown=gate.helpShown;
         if(verdict!=='take')return undefined;
         const before=weapons.inventory.selected,given=weapons.inventory.give(weapon,gate.ammo);
         if(!given)return undefined;
         if(weapons.inventory.selected!==before)void weaponView.equip(weapons.inventory.selected);
         const name=WEAPONS.find(w=>w.id===weapon)?.name??'Weapon';
         sound.frontend(AE_FRONTEND.pickupWeapon);
         return name;
        });
        let playerSurface: import('./assets/surfaceAudio').FootstepCategory | undefined = importedScene ? 'concrete' : undefined,playerSurfaceFlags:import('./assets/surfaceAudio').SurfaceAudioFlags|undefined;
        if (importedScene && sim.player.grounded) {
          const hit=sampleNativeGroundHit(sim.world,sim.player.position,sim.playerCollider);
          const placement=hit&&importedScene.sources.get(hit.collider.handle);
          const contact=hit&&nativeGroundSurface(hit,placement);
          lastGround=contact;
          if(hit&&sim.playerCollider.isEnabled()){
           const prop=placement?undefined:scriptObjectViews?.collisionSource(hit.collider.handle);
           const light=contact?.light??(prop&&nativeCollisionSurface(prop,hit)?.light);
           if(light!==undefined)render.recordGroundContact(light,step*50);
           else if(!placement&&!prop){
            const vehicle=vehicleAtContact(hit.collider);
            if(vehicle)render.recordVehicleContact(vehicle);
           }
          }
          playerSurfaceFlags=contact?surfaceAudio?.byId.get(contact.material):undefined;
          // Feet under open water step and land on the swimming bank even over dry collision.
          const waterAt=render.lighting.water.levels?.level(sim.player.position.x,-sim.player.position.z,sim.player.position.y);
          playerSurfaceFlags=wadingSurface(playerSurfaceFlags,waterAt===undefined?undefined:waterAt-sim.player.position.y);
          playerSurface=nativeFootstepCategory(playerSurfaceFlags);
        }
        const action=render.nativeCharacter?.currentAction;
        if(!worldCar?.occupied&&!fleet?.occupiedPlane&&!fleet?.occupiedBoat&&!fleet?.occupiedBike)sound.tick(sim, render.nativeCharacter?.landingFootContacts, playerSurface,{surface:playerSurfaceFlags,move:action==='sprint'?'sprint':action==='run'?'run':'walk'});
        if(gameFrameDue){
          // CGame::Process updates the audio zones before the scripts.
          const c=render.camera.position;
          mission?.runtime.game.audioZones.update(false,[c.x,-c.z,c.y],gameFrameCounter);
          stepMissionFrame();
          // A script can request a transfer partway through a catch-up frame.
          if(savedTransfer||scriptAreaHold||streamingPaused()||interiorTransfer)clock.reset();
          else stepWorldFrame();
        }
      });
      frameProfile.steps+=performance.now()-tSteps-(frameProfile.population-populationBefore);
    }
    // Use completed steps for work that runs once per draw. The phone
    // catch-up limit and streaming holds can discard part of the frame.
    const simulatedSeconds=(clock.tick-frameStartTick)*clock.step;
    const simulatedMs=gameTimeMs-frameStartGameTimeMs;
    if(hintPlayMs<20000&&!mission?.runtime.game.widescreenOn){
     hintPlayMs+=simulatedMs;
     if(hintPlayMs>=20000)hud.element.classList.add('playing-long');
    }
    if(paused||streamingPaused()||interiorTransfer||navigation?.open||arsenal.open)input.dropPresses();
    render.lighting.lightningFlash=weatherStarted&&weather.lightningFlash;
    const tBetween=performance.now();
    if(!paused&&!navigation?.open&&!arsenal.open){stepPrebuild();if(!loadingCheckpoint()){scriptSceneTransfer();requestFollowingTerrain();}}
    // A passenger whose car has gone or burnt out is set down beside it.
    if(playerPassenger&&(playerPassenger.car.disposed||playerPassenger.car.wrecked))leavePassengerSeat();
    // A bike can throw its pillion during physics; keep the fall's position and momentum when clearing the render seat.
    if(playerPassenger&&!playerPassenger.car.playerPassengerSeat){playerPassenger=undefined;passengerExitPending=false;}
    const occupiedCar=worldCar?.occupied?worldCar:fleet?.occupied;
    const drivenVehicle=occupiedCar??fleet?.occupiedBike??fleet?.occupiedBoat??fleet?.occupiedPlane;
    // FindPlayerVehicle includes passengers. Use the same body and speed for
    // radar and city sound, but reserve radio ownership for the driver.
    const ride=playerPassenger?.car??drivenVehicle;
    const rideBody=ride&&attachedBody(ride);
    const rideVelocity=rideBody?.linvel();
    render.contactVehicle=ride;
    render.vehicleView=!!render.contactVehicle;
    render.bikeView=!!fleet?.occupiedBike;
    render.mountHeading=bikeMount.phase==='mount'?bikeMount.bike?.heading():undefined;
    {
      const p=sim.player,water=render.lighting.water.levels?.level(p.position.x,-p.position.z,p.position.y),entering=carEntry.active&&['approach','align','locked','open','pullout','getIn','closeInside','shuffle'].includes(carEntry.phase!);
      const inCar=!!worldCar?.occupied||!!fleet?.occupiedPlane||!!fleet?.occupiedBoat||carEntry.seated||carEntry.phase==='waitSlow'||carEntry.phase==='getOut';
      render.playerShadowAllowed=playerRealTimeShadow()&&drawsRealTimeShadow({submerged:water!==undefined&&water>p.position.y,vehicle:fleet?.occupiedBike?'bike':inCar?'other':undefined,enteringAsDriver:entering?'other':undefined,
        // The drawn ped's root is its matrix position: a unit above the feet on foot, the seat when riding.
        alive:p.health>0,originZ:render.nativeCharacter?.root.getWorldPosition(scratchSpine).y??p.position.y+PED_ORIGIN_HEIGHT,spine1Z:render.nativeCharacter?.bonePosition(3,scratchSpine)?.y,ducking:p.crouched});
    }
    installSwimClips();if(!builtBody)rebuildPlayerIfNeeded();applyPlayerMotionGroup();
    const cameraPlane=playerAircraft();render.vehicleDistance=cameraPlane?Math.max(22,cameraPlane.assets.collision!.bounds.radius*2.5):9;render.vehicleLooks=!cameraPlane;
    // CCam::Process_FollowCar_SA with a trailer in tow (iOS 0x10020fca4): a blend rises 0.02 a timestep to 1 (and drops
    // to 0 at once with none); the car's length, twice its bounds' |min y|, grows by half the blend times the distance
    // from its bounds' top corner to the trailer's bottom one. The port's chase distance is AUTHORED, so it grows in the
    // same proportion; the focus is moved below.
    {const car=worldCar?.occupied?worldCar:fleet?.occupied,towed=car?.towedVehicle;
     towCameraBlend=towed&&!paused?Math.min(1,towCameraBlend+dt):towed?towCameraBlend:0;
     if(car&&towed&&towCameraBlend>0){const a=car.assets.collision.bounds,b=towed.assets.collision.bounds,length=2*Math.abs(a.min[1]);
      if(length>0)render.vehicleDistance*=(length+.5*towCameraBlend*Math.hypot(a.max[0]-b.min[0],a.max[1]-b.min[1],a.max[2]-b.min[2]))/length;}}
    guard('pedestrians.render',()=>pedestrians?.render(alpha,weapons.vision==='infrared'));
    for(const plane of fleet?.planes??[])plane.update(alpha);
    for(const boat of fleet?.boats??[])boat.update(alpha);
    for(const bike of fleet?.bikes??[])bike.update(alpha);
    for(const train of fleet?.trains??[])train.update();
    // Process_1stPerson ignores the dummy's x, adds (0, .08, .62) in model space, then lifts boats .5 in world Z.
    // A boat's descriptor maps ped_frontseat to dummy slot 0 (DUMMY_LIGHT_FRONT_MAIN). Sample the updated render
    // roots so the camera and the hull use the same interpolated pose. A bike's height is its rider's neck + .15.
    render.bumperAllowed=!mission?.runtime.game.camera.disableFirstPersonInCar;
    {
      // CTimer input adapter: elapsed game time since the previous rendered frame, capped at three native steps.
      // Pauses/streaming holds advance no game time and therefore add no camera movement lead.
      const cameraStep=Math.fround(Math.min(3,Math.max(0,(gameTimeExact-bumperGameTime)/20)));bumperGameTime=gameTimeExact;
      const passenger=playerPassenger?.car,car=worldCar?.occupied?worldCar:fleet?.occupied??(isScriptCar(passenger)?passenger:undefined),bike=fleet?.occupiedBike??(isScriptBike(passenger)?passenger:undefined),boat=fleet?.occupiedBoat;
      const frameOf=(root:Object3D,dummy:{x:number;y:number;z:number}|undefined,boat=false,position=root.position)=>{const q=root.quaternion,matrix=nativeMatrixOf(q,position),source=nativeVehicleBumperSource({boat,dummy:[dummy?.x??0,dummy?.y??0,dummy?.z??0],matrix,position:matrix.position});return {vehicle:root,source:{x:source[0],y:source[2],z:-source[1]},quaternion:{x:q.x,y:q.y,z:q.z,w:q.w}};};
      if(car){render.bumper=frameOf(car.car.root,car.car.nativeFramePosition('ped_frontseat'));}
      else if(bike){
        const b=frameOf(bike.root,bike.seat(),false,bike.renderBodyPosition);
        if(bike.quad||render.cameraSettings.vehicle!=='bumper')render.bumper=b;
        else{
          // Process_1stPerson's visibility test uses the camera axes on entry, before it replaces the final basis.
          const front=render.camera.getWorldDirection(new Vector3()),up=new Vector3(0,1,0).applyQuaternion(render.camera.quaternion);
          render.bumper={...b,sourceForCamera:()=>{
            const neck=bike===playerPassenger?.car?occupants.boneOf(`script:${bike.body.handle}:driver`,4,scratchSpine):render.nativeCharacter?.bonePosition(4,scratchSpine);if(!neck)return b.source;
            const v=bike.body.linvel(),p=bike.body.translation(),stage=nativeBikeBumperCamera({source:[b.source.x,-b.source.z,b.source.y],position:[p.x,-p.z,p.y],neck:[neck.x,-neck.z,neck.y],velocity:[v.x/50,-v.z/50,v.y/50],timeStep:cameraStep,front:[front.x,-front.z,front.y],up:[up.x,-up.z,up.y]});
            const from={x:stage.lineFrom[0],y:stage.lineFrom[2],z:-stage.lineFrom[1]},delta={x:stage.lineTo[0]-stage.lineFrom[0],y:stage.lineTo[2]-stage.lineFrom[2],z:-(stage.lineTo[1]-stage.lineFrom[1])},length=Math.hypot(delta.x,delta.y,delta.z);
            const blocked=length>0&&sim.world.castRay(new RAPIER.Ray(from,{x:delta.x/length,y:delta.y/length,z:delta.z/length}),length,true,RAPIER.QueryFilterFlags.ONLY_FIXED|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,undefined,collider=>{const kind=importedScene?.sources.get(collider.handle)?.entityKind;return kind!=='dummy'&&kind!=='object';})!==null;
            const source=blocked?stage.blockedSource:stage.source;return {x:source[0],y:source[2],z:-source[1]};
          }};
        }
      }
      else if(boat){render.bumper=frameOf(boat.root,boat.seat(),true);}
      else render.bumper=undefined;
      const selected=car??bike??boat,bumper=render.bumper;
      if(selected&&bumper){
        const body=car?car.car.body:(bike??boat)!.body,type=boat?5:bike?.isBike?9:0,appearance=type===5?4:type===9?2:1;
        bumper.upZ=nativeMatrixOf(body.rotation(),body.translation()).up[2];
        bumper.viewForCamera=(look,source)=>{
          const neck=boat&&render.nativeCharacter?.inVehiclePose&&render.vehiclePose?.frame.vehicle===boat.root?render.nativeCharacter.bonePosition(4,scratchSpine):undefined;
          const result=nativeVehicleBumperLook({vehicleType:type,appearance,behind:look==='behind',right:look==='right',driver:!!neck,neck:neck?[neck.x,-neck.z,neck.y]:[0,0,0],source:[source.x,-source.z,source.y],matrix:nativeMatrixOf(body.rotation(),body.translation())});
          const point=(v:readonly number[])=>({x:v[0],y:v[2],z:-v[1]});return {source:point(result.source),front:point(result.front),up:point(result.up),near:result.near};
        };
      }
    }
    const aircraft=fleet?.controlledPlane;hud.element.classList.toggle('flying',!!aircraft);flightInstruments.toggleAttribute('hidden',!aircraft);if(aircraft)flightInstruments.textContent=touch
     // A phone's short screen gets one line, a stall first: the name shows below and the buttons say what they do.
     ?`${aircraft.stall?'STALL — lower nose · ':''}${Math.round(aircraft.airspeed*3.6)} km/h · ${Math.round(aircraft.altitude)} m${aircraft.retractableGear?` · Gear ${aircraft.gearUp?'UP':'DOWN'}`:''}${aircraft.modelId===520?` · ${aircraft.vtol?'VERTICAL':'FORWARD'}`:''}`
     :`${aircraft.name} · ${Math.round(aircraft.airspeed*3.6)} km/h · ${Math.round(aircraft.altitude)} m AGL · Throttle ${Math.round(aircraft.throttle*100)}% · Gear ${aircraft.gearUp?'UP':'DOWN'}${aircraft.modelId===520?` · ${aircraft.vtol?'VERTICAL':'FORWARD'} [T]`:''}${aircraft.armed?` · Guns [Ctrl]${aircraft.rocketsArmed?` · Rockets [B]`:''}`:''}${aircraft.stall?' · STALL — lower nose':''} | W/S throttle · ↓/↑ pitch · A/D bank · Q/E turn · G gear · Space ${aircraft.helicopter||aircraft.modelId===520&&aircraft.vtol?'hover':'brake'}${aircraft.remoteControlled?' · Remote control':' · F exit'}`;
    for(const car of fleet?.cars??[]){car.car.update(alpha);car.car.setNight(nativeDayNightBalance(sim.timeMinutes));}
    // CSkidmarks::Update in the game frame, then each car's PreRender registers its wheels, then Render.
    if(!paused&&!navigation?.open&&!arsenal.open&&roadSurfaces){const surfaces=roadSurfaces,now=Math.floor(elapsed*1000);skids.update(now);
      for(const car of fleet?.cars??[])skids.lay(car,now,{skidMark:material=>surfaces.records.get(material)?.skidMark,water:material=>!!surfaces.records.get(material)?.values.water},render.camera);}
    skids.render(Math.floor(elapsed*1000),nativeDayNightBalance(sim.timeMinutes));
    // The car over a stuck CJ runs him over only while the world runs, not under the pause menu, map or arsenal.
    playerDamageReactions(simulatedSeconds);
    breakPieces.sync(breakManager);
    syncMovedProps();
    const leavingAll=carEntry.npcPoses();
    const policeCars=new Set(police?.units.map(u=>u.car));
    // CTheCarGenerators holds the script's generators in the same array as the world's, so the fleet is given
    // both; the list only changes when the script makes one, so it is rebuilt then rather than every frame.
    if(mission&&fleet){
     // Counting is cheap; building the list is not, so it is only built when the count has moved.
     const count=mission.scriptCarGeneratorCount();
     if(count!==scriptGeneratorCount){
      scriptGeneratorCount=count;
      fleet.setGenerators([...worldGenerators,...mission.scriptCarGenerators()]);
     }
    }
    // CRestart is one table in the original: once the script has filled its restart table, the game's respawn
    // reads that same table, so every change the script makes (and every override a restart spends) is shared.
    if(mission&&gameLogic.restart!==mission.scriptRestart()&&mission.scriptRestartRevision()>0)gameLogic.restart=mission.scriptRestart();
    // CStuntJumpManager's list is the script's own; the browser's was read ahead and is replaced by it.
    if(mission&&stuntJumps){
     const scripted=mission.scriptStuntJumps();
     if(scripted.length!==scriptStuntJumpCount){scriptStuntJumpCount=scripted.length;stuntJumps.setJumps(scripted);}
    }
    // CSetPieces' table is the script's too.
    if(mission&&setPieces){
     const count=mission.scriptSetPieceCount();
     if(count!==scriptSetPieceCount){scriptSetPieceCount=count;setPieces.setPieces(mission.scriptSetPieces());}
    }
    if(scriptObjectViews&&mission){
      // The script's objects g_breakMan took this frame, broken from the models still drawn before the views hide them.
      const broken=mission.runtime.game.objects.broken;
      for(const {handle,justFaces} of broken){
        const source=scriptObjectViews.breakSource(handle);
        if(source)breakModel(source.model,source.textures,source.bounds,source.matrix,justFaces,objectDefValues(source.id)??{});
      }
      broken.length=0;
      mission.refreshAttachments();
      // The crane arms' ropes (CObject::ProcessControlLogic) and CRopes::Update move the hooks and loads before their bodies sync.
      mission.stepRopes(simulatedSeconds);
      scriptObjectViews.update(mission.scriptObjects(),simulatedSeconds);
      {const c=render.camera.position;(ropeViews??=new NativeRopes(render.scene)).update(mission.ropes.visible({x:c.x,y:-c.z,z:c.y},ROPE_RENDER_RANGE));}
    }
    // CCamera's fixed mode, which the script takes and gives back. The browser keeps its own camera until the
    // script asks for one, and takes it back as soon as the script restores it — anything else the browser had
    // fixed, a stunt jump above all, is left where it was.
    // The cutscene's fly-by (CCam::Process_FlyBy), native axes to the renderer's.
    const flyBy=cutscenes?.running?cutscenes.camera:undefined;
    if(flyBy){const s=flyBy.source,t=flyBy.target,u=flyBy.up;cutsceneFixedCamera=render.fixedCamera={position:new Vector3(s.x,s.z,-s.y),target:()=>new Vector3(t.x,t.z,-t.y),up:new Vector3(u.x,u.z,-u.y),fov:flyBy.fov};}
    else if(cutsceneFixedCamera){if(render.fixedCamera===cutsceneFixedCamera)render.fixedCamera=undefined;cutsceneFixedCamera=undefined;}
    // A loaded cutscene's cast is lit as a ped is; the player is held from its load until the scene window holds him.
    if(cutscenes&&cutscenes.state!=='none'){const rgb=render.lighting.nativeObjectAmbient,m=render.lighting.sunLightMultiplier,a=cutscenes.ambient;if(rgb)a.color.value.set(rgb[0]*m,rgb[1]*m,rgb[2]*m);a.enabled.value=!!rgb;}
    cutsceneScene();
    if(cutsceneReturn&&cutsceneHoldUntil)cutsceneHoldUntil=Math.max(cutsceneHoldUntil,performance.now()+1000);
    if(cutsceneHoldUntil&&(performance.now()>cutsceneHoldUntil||!savedTransfer&&!savedTransferInstalling&&!scriptSceneDirty&&(importedScene?.area===0?!follower?.snapshot().enabled||follower.covers(sim.player.position):!!interiorCentre&&Math.hypot(sim.player.position.x-interiorCentre.x,-sim.player.position.z-interiorCentre.y)<INTERIOR_COLLISION_REACH)))cutsceneHoldUntil=0;
    sim.playerHeld=!!cutscenes&&cutscenes.state!=='none'||cutsceneHoldUntil>0;
    if(mission&&!flyBy){
     const scripted=mission.scriptCamera();
     if(scripted){scriptFixedCamera=render.fixedCamera={nativeMode:mission.runtime.game.camera.modeToGoTo,
      letterboxed:mission.runtime.game.widescreenOn,position:new Vector3(scripted.position.x,scripted.position.y,scripted.position.z),
      target:()=>new Vector3(scripted.target.x,scripted.target.y,scripted.target.z),roll:'roll' in scripted?scripted.roll:undefined,fov:'fov' in scripted?scripted.fov:undefined};}
     else if(scriptFixedCamera&&render.fixedCamera===scriptFixedCamera){render.fixedCamera=undefined;scriptFixedCamera=undefined;}
    }
    occupants.update([...occupants.drivers(fleet?.cars??[],car=>policeCars.has(car)||!!driveby?.covers(car)||!!emergency?.covers(car)),...occupants.motorcyclists(fleet?.bikes??[],(block,name)=>carEntry.clips.peek(block,name)),...leavingAll.map(({pose:leaving,clip:leavingClip})=>({key:`leaving:${leaving.car.car.body.handle}:${leaving.seat}`,car:leaving.car,model:leaving.who?.model??occupants.driverModel(leaving.car),local:leaving.local,clip:leaving.clip,seconds:leaving.seconds,animation:leavingClip.clip,renderWithVehicle:false,insideVehicle:leaving.insideVehicle,scorched:leaving.who?.scorched})),...(police?.poses().map(p=>({...p,key:`police:${p.car.car.body.handle}:${p.seat}`}))??[]),...(emergency?.poses().map(p=>({...p,key:`emergency:${p.car.car.body.handle}:${p.seat}`}))??[]),...(driveby?.poses()??[]),...carEntry.passengerPoses(d=>{const name=scriptDriveByCarClip(d),clip=driveby?.clip(name);return clip&&clip.duration>0?{clip:name,seconds:Math.min(d.poseSeconds,clip.duration),animation:clip,carAim:d.carAim,gun:driveby?.gun?.asset}:undefined;}),...carEntry.leavingPoses(),...scriptOccupantPoses(driveby,(block,name)=>carEntry.clips.peek(block,name),gameTimeMs)]);
    const entryPose=carEntry.pose(),entryClips=entryPose&&carEntry.requiredClips();
    const entryPlane=fleet?.entryPlane;
    if(entryClips&&render.nativeCharacter)render.nativeCharacter.installVehicleClips(entryClips,['car_rollout_lhs','car_rollout_rhs']);
    // The climb's clip lengths come from ped.ifp; climbing waits for them.
    if(!sim.climbDurations){const clips=CLIMB_CLIPS.map(name=>carEntry.clips.peek('ped',name));if(clips.every(clip=>clip))sim.climbDurations=Object.fromEntries(CLIMB_CLIPS.map((name,i)=>[name,clips[i]!.duration])) as Record<typeof CLIMB_CLIPS[number],number>;}
    // CTaskSimpleClimb's partial CLIMB_* association, standing at the ped position with its root translation.
    const climbAnim=sim.climb?.anim,climbJump=sim.climbJumpSeconds,climbClips=(climbAnim||climbJump!==undefined||swimJumpoutSeconds!==undefined)&&render.nativeCharacter?CLIMB_CLIPS.map(name=>[name.toLowerCase(),carEntry.clips.ped(name)] as const):undefined;
    if(climbClips?.every(([,clip])=>clip))render.nativeCharacter!.installVehicleClips(Object.fromEntries(climbClips) as Record<string,import('./assets/ifp').NativeAnimation>);
    const p=sim.player,lerp=(a:number,b:number)=>a+(b-a)*alpha;
    render.cameraFocus=undefined;
    if(sim.climb){
      // GetCameraTargetPos, in feet space.
      const focus=sim.climb.cameraTarget({x:lerp(p.previous.x,p.position.x),y:-lerp(p.previous.z,p.position.z),z:lerp(p.previous.y,p.position.y)+1});
      render.cameraFocus={x:focus.x,y:focus.z-1,z:-focus.y};
    }
    // The same camera's focus with a trailer in tow: halfway to the trailer's origin at the full blend, and up by the
    // blend times how far the trailer's top stands over the car's.
    {const car=worldCar?.occupied?worldCar:fleet?.occupied,towed=car?.towedVehicle;
     if(!sim.climb&&car&&towed&&towCameraBlend>0){
      const k=.5*towCameraBlend,t=towed.car.body.translation(),x=lerp(p.previous.x,p.position.x),y=lerp(p.previous.y,p.position.y),z=lerp(p.previous.z,p.position.z);
      const rise=towCameraBlend*Math.max(0,towed.assets.collision.bounds.max[2]-car.assets.collision.bounds.max[2]);
      render.cameraFocus={x:x+(t.x-x)*k,y:y+(t.y-y)*k+rise,z:z+(t.z-z)*k};
     }}
    const passengerBike=playerPassenger&&isScriptBike(playerPassenger.car)?playerPassenger.car:undefined;
    const passengerBikePose=passengerBike?.riderPose(),passengerBlock=passengerBikePose?.block;
    const passengerSeat=playerPassenger&&passengerSeatLocal(playerPassenger.car,playerPassenger.seat),passengerClip=passengerBikePose?passengerBikePose.passenger:playerPassenger&&sitClip(playerPassenger.car.modelFlags,false);
    const passengerFrame=playerPassenger&&isScriptCar(playerPassenger.car)?carEntry.passengerFrame(playerPassenger.car,playerPassenger.seat):passengerSeat?{local:passengerSeat}:undefined;
    if(passengerClip){const clip=passengerBlock?carEntry.clips.peek(passengerBlock,passengerClip):carEntry.clips.ped(passengerClip);if(clip)render.nativeCharacter?.installVehicleClips({[passengerClip.toLowerCase()]:clip});}
    if(playerPassenger&&passengerFrame&&passengerClip&&render.nativeCharacter?.hasVehicleClip(passengerClip)){
      // The passenger sits in his seat (CTaskSimpleCarDrive's sit, not the driver's).
      render.vehiclePose={frame:{vehicle:playerPassenger.car.car.root,...passengerFrame},pose:{clip:passengerClip,seconds:passengerBlock?carEntry.clips.peek(passengerBlock,passengerClip)?.duration??0:0,blend:1}};
    }else if(climbAnim&&render.nativeCharacter?.hasVehicleClip(climbAnim.clip.toLowerCase())){
      render.vehiclePose={frame:{position:{x:lerp(p.previous.x,p.position.x),y:lerp(p.previous.y,p.position.y)+1,z:lerp(p.previous.z,p.position.z)},heading:p.heading},pose:{clip:climbAnim.clip.toLowerCase(),seconds:climbAnim.time,blend:climbAnim.blend}};
    }else if(swimJumpoutSeconds!==undefined&&sim.player.swimming&&render.nativeCharacter&&(()=>{const clip=carEntry.clips.peek('swim','Swim_Jumpout');if(clip&&!render.nativeCharacter.hasVehicleClip('swim_jumpout'))render.nativeCharacter.installVehicleClips({swim_jumpout:clip});return !!clip&&render.nativeCharacter.hasVehicleClip('climb_jump');})()){
      // CTaskSimpleSwim::ProcessSwimAnims, SWIM_BACK_TO_SURFACE: SWIM_JUMPOUT, then CLIMB_jump.
      const pose=swimJumpoutPose(swimJumpoutSeconds,carEntry.clips.peek('swim','Swim_Jumpout')?.duration??0);
      render.vehiclePose={frame:{position:{x:lerp(p.previous.x,p.position.x),y:lerp(p.previous.y,p.position.y)+1,z:lerp(p.previous.z,p.position.z)},heading:p.heading},pose:{...pose,blend:1}};
    }else if(climbJump!==undefined&&render.nativeCharacter?.hasVehicleClip('climb_jump')){
      // CTaskSimpleJump::Launch blends CLIMB_jump for a climb jump; CTaskSimpleInAir keeps it while it plays.
      render.vehiclePose={frame:{position:{x:lerp(p.previous.x,p.position.x),y:lerp(p.previous.y,p.position.y)+1,z:lerp(p.previous.z,p.position.z)},heading:p.heading},pose:{clip:'climb_jump',seconds:climbJump,blend:1}};
    }else if(entryPose&&render.nativeCharacter?.hasVehicleClip(entryPose.clip)){
      const world=entryPose.world?{x:p.previous.x+(p.position.x-p.previous.x)*alpha,y:p.previous.y+(p.position.y-p.previous.y)*alpha+1,z:p.previous.z+(p.position.z-p.previous.z)*alpha}:undefined;
      render.vehiclePose={frame:entryPose.car?{vehicle:entryPose.car.car.root,local:entryPose.local,headingOffset:entryPose.headingOffset,renderWithVehicle:carEntry.phase==='seated'||carEntry.phase==='waitSlow'}:{position:world,heading:entryPose.heading},pose:{clip:entryPose.clip,seconds:entryPose.seconds,blend:entryPose.blend,overlay:entryPose.overlay,overlays:entryPose.overlays,partials:entryPose.partials}};
    }else if(bikeMount.active&&render.nativeCharacter&&bikeMount.pose()){
      // Bike jump-on and get-off: bike space at the side point (the clip's root carries the body), or the world once a
      // get-off-back has set the rider out.
      const pose=bikeMount.pose()!;render.nativeCharacter.installVehicleClips(bikeMount.requiredClips());
      render.vehiclePose=pose.world?{frame:{position:{x:p.previous.x+(p.position.x-p.previous.x)*alpha,y:p.previous.y+(p.position.y-p.previous.y)*alpha+1,z:p.previous.z+(p.position.z-p.previous.z)*alpha},heading:pose.heading},pose:{clip:pose.clip,seconds:pose.seconds,blend:1}}
        :{frame:{vehicle:pose.bike!.root,local:pose.local,renderWithVehicle:false},pose:{clip:pose.clip,seconds:pose.seconds,blend:1}};
    }else if(entryPlane?.entry&&render.nativeCharacter?.hasVehicleClip(entryPlane.entry.steps[entryPlane.entry.index].clipName)){
      // Choreographed aircraft entry/exit (clips resolved through the handling anim group).
      const e=entryPlane.entry,step=e.steps[e.index],seat=entryPlane.seat();
      if(e.phase==='getin'&&seat)render.vehiclePose={frame:{vehicle:entryPlane.root,local:seat,renderWithVehicle:false},pose:{clip:step.clipName,seconds:e.time,blend:1}};
      else{const p=sim.player.position;render.vehiclePose={frame:{position:{x:p.x,y:p.y+1,z:p.z},heading:sim.player.heading},pose:{clip:step.clipName,seconds:e.time,blend:1}};}
    }else if(fleet?.occupiedPlane&&render.nativeCharacter){
      // CTaskSimpleCarDrive in an aircraft: ProcessDrivingAnims' ride set at the mirrored ped_frontseat dummy.
      const plane=fleet.occupiedPlane,seat=plane.seat(),v=plane.body.linvel(),ride=nativeRideAnims({low:!!(plane.modelFlags&MODEL_FLAG.low),kart:false,truck:false,drivingSkill:carEntry.drivingSkill,speed:Math.hypot(v.x,v.y,v.z)});
      const idle=carEntry.clips.ped(ride.idle);if(!idle)void carEntry.clips.block('ped').catch(()=>{});
      if(seat&&idle){
        render.nativeCharacter.installVehicleClips(Object.fromEntries([ride.idle,ride.left,ride.right].flatMap(name=>{const clip=carEntry.clips.ped(name);return clip?[[name.toLowerCase(),clip]]:[];})));
        render.vehiclePose={frame:{vehicle:plane.root,local:seat},pose:{clip:ride.idle.toLowerCase(),seconds:idle.duration,blend:1,overlay:nativeSteerOverlay(plane.steerAngle,ride)}};
      }else render.vehiclePose=undefined;
    }else if(fleet?.occupiedBoat&&render.nativeCharacter){
      // CCarEnterExit::AddInCarAnim (iOS 0x1003e9754) stands a boat's driver in DRIVE_BOAT, or sits him in CAR_SIT in a
      // boat with m_bSitInBoat; ProcessDrivingAnims then runs the boat set's or the car set's idle and steering over it.
      // (gta-reversed has the m_bSitInBoat test the other way round.)
      const boat=fleet.occupiedBoat,seat=boat.seat(),ride=boatRideAnims(boat,carEntry.drivingSkill),idle=carEntry.clips.ped(ride.idle);
      if(!idle)void carEntry.clips.block('ped').catch(()=>{});
      if(seat&&idle){
        render.nativeCharacter.installVehicleClips(Object.fromEntries([ride.idle,ride.left,ride.right,ride.back].flatMap(name=>{const clip=carEntry.clips.ped(name);return clip?[[name.toLowerCase(),clip]]:[];})));
        render.vehiclePose={frame:{vehicle:boat.root,local:seat},pose:{clip:ride.idle.toLowerCase(),seconds:idle.duration,blend:1,partials:boat.driving.partials()}};
      }else render.vehiclePose=undefined;
    }else if(fleet?.occupiedBike&&render.nativeCharacter){
      // Ride base with synchronized pedal/sprint partial associations at the saddle dummy.
      const bike=fleet.occupiedBike,pose=bike.riderPose(),seat=pose.seat;
      const idle=carEntry.clips.peek(pose.block,pose.idle),lean=pose.overlay?carEntry.clips.peek(pose.block,pose.overlay.clip):undefined,hop=pose.hop?carEntry.clips.peek(pose.block,pose.hop.clip):undefined;
      if(seat&&idle){
        const partials=[...(hop&&pose.hop?[pose.hop]:[]),...(pose.partials??[])],loaded=partials.flatMap(layer=>{const clip=carEntry.clips.peek(pose.block,layer.clip);return clip?[[layer.clip,clip] as const]:[];});
        render.nativeCharacter.installVehicleClips(Object.fromEntries([[pose.idle,idle],...(lean&&pose.overlay?[[pose.overlay.clip,lean]]:[]),...loaded]));
        render.vehiclePose={frame:{vehicle:bike.root,local:seat},pose:{clip:pose.idle,seconds:pose.baseTime??(idle.duration>0?pose.time%idle.duration:0),blend:1,partials,overlays:lean&&pose.overlay?[{...pose.overlay,seconds:lean.duration}]:[]}};
      }else render.vehiclePose=undefined;
    }else render.vehiclePose=undefined;
    if(render.vehiclePose?.frame.vehicle)render.vehiclePose.pose.scriptAnimation=playerTasks.animation;
    if(carEntry.error){hud.message(carEntry.error);carEntry.error=undefined;}
    if(simulatedSeconds>0){
      if(mission&&(mission.scriptFireCount()>0||scriptFiresBurning>0)){
        scriptFiresBurning=mission.scriptFireCount();
        mission.scriptFiresWentOut(weapons.fires.syncScriptFires(mission.scriptFires()));
      }
      worldFx.syncFires(weapons.fires.active);
      const onFoot=!remoteMode()&&!drivenVehicle&&(!carEntry.active||carEntry.phase==='approach');
      if(onFoot){
        wadeWalkers[0]=sim.player;
        if(pedestrians)pedestrians.walkers(wadeWalkers,1);
        else wadeWalkers.length=1;
      }else wadeWalkers.length=0;
      worldFx.step(simulatedSeconds,fleet?.cars??[],weapons.hazards,fleet?.planes??[],wadeWalkers,fleet?.boats??[]);
    }
    frameProfile.between+=performance.now()-tBetween;const tRender=performance.now();
    // Held by an overlay, the start screen or a blocking load, the world does not move: it is drawn a few times, then again
    // only when something may change it (a touch, a key, a setting, a resize, a restored display, a streamed window
    // swapped in) or every two seconds, not ten times a second: a phone left on the title or paused keeps its GPU, and
    // its battery, idle. The map's own canvas draws independently.
    let draw=true;
    if(!started||menuHeld||modelLoad){
      draw=heldDrawDue(now);
      if(draw){heldDrawnAt=now;if(heldRedraws>0)heldRedraws--;}
    }else redrawHeld();
    if(draw){
    render.lighting.water.textureTimeMs=gameTimeMs;
    render.update(dt, alpha, input, elapsed, paused||streamingPaused()||!!navigation?.open||arsenal.open, aimCameraPrepared);
    frameProfile.render+=performance.now()-tRender;frameProfile.frames++;}
    party.frame(now);
    wantedHud.update(law,gameTimeMs,gameFrameCounter);
    arsenal.update(weaponView.error,weaponView.crosshair);
    hud.weapon(weapons.inventory.weapon.name,weaponView.icon,weapons.inventory.selected===0);
    // CTaskSimplePlayerOnFoot::PlayIdleAnimations on CPad's untouched time (game time: it stops while paused). Ducking,
    // aiming, moving, disabled control or a vehicle count as touching.
    {const view=render.nativeCharacter,onFoot=sim.playerBody.isEnabled()&&sim.playerCollider.isEnabled()&&!sim.player.swimming;
     // SetTouched too in widescreen and under DisablePlayerControls (a scripted scene never idles). Aiming is not a
     // touch in the original, but the browser's reaction clips take the whole body, so the aim keeps counting from zero.
     if(input.touches!==playerIdleTouches||!onFoot||sim.player.crouched||sim.player.speed>.1||weapons.aiming||law.arrested||sim.knockdown>0||sim.climbing||sim.player.health<=0||!!mission?.runtime.game.widescreenOn||playerControlsDisabled()){playerIdleTouches=input.touches;playerUntouchedMs=0;}
     else playerUntouchedMs+=simulatedMs;
     if(view&&playerIdleClips&&view!==playerIdleRefused){
      // A rig without the native skeleton (a test or local character) cannot bind the clips; it just gets no idles.
      if(!view.hasReaction('stretch')){try{view.installReactions(playerIdleClips);}catch{playerIdleRefused=view;}}
      if(view!==playerIdleRefused){
       const playing=(PLAYER_IDLE_CLIPS as readonly string[]).includes(view.reactionName??'');
       const next=playerIdles.step(playerUntouchedMs,playing,Math.random);
       if(next==='stop')view.clearReaction();else if(next&&!view.reactionName)view.playReaction(next);
      }
     }}
    {const id=weapons.inventory.selected,a=weapons.inventory.ammo.get(id),info=weapons.inventory.info();hud.ammo(a?hudAmmoText({type:id,clipSize:weapons.inventory.magazine(),inClip:a.clip,total:a.clip+a.reserve,fire:info?info.fire:undefined,slot:info?info.slot:undefined}):undefined);}
    // A camera shutter or SCM's TAKE_PHOTO captures the rendered frame before the flash.
    const photoScript=mission?.runtime.game;
    if(draw&&(weapons.photoRequested||photoScript?.takePhoto)){
     let save=weapons.photoRequested;
     if(photoScript?.takePhoto){
      save ||= photoScript.savePhotoFromScript;
      photoScript.takePhoto=false;
      photoScript.savePhotoFromScript=false;
     }
     snapShotClock=0;
     if(weapons.photoRequested){
      weapons.photoRequested=false;
      const muzzle=weapons.muzzle?.();if(muzzle)worldFx.objectFx('camflash',[muzzle.x,-muzzle.z,muzzle.y]);
      pickups.pictureTaken(render.camera,render.fov);markPhotographed();
     }
     if(save){
      canvas.toBlob(blob=>{
       if(!blob)return;
       const url=URL.createObjectURL(blob),link=document.createElement('a');
       link.href=url;link.download=`San-Andreas-${Date.now()}.png`;link.click();
       setTimeout(()=>URL.revokeObjectURL(url),10000);
       hud.message('Photo saved');
      });
     }
    }
    if(checkpoint?.startedAt!==undefined&&!paused&&checkpoint.terrain!==undefined&&(startupStatsBound||checkpoint.scriptsUnavailable)){
      checkpoint.startedAt=undefined;
      if(checkpoint.terrain&&mission)mission.runtime.game.currentArea=checkpoint.location.area??0;
      restoreSavedLocation(checkpoint.location,checkpoint.terrain,true);
      // Only the final handoff has the saved body stats and the derived health limit.
      // Earlier terrain placement can run before MAIN, and loading must not pass six hours again.
      const maxHealth=mission?.runtime.game.playerInfo.maxHealth;
      if(maxHealth&&maxHealth>0)sim.player.health=checkpointHealth(maxHealth);
      if(checkpoint.terrain){
        restoreCheckpointEnvironment(checkpoint.location);
        render.camDirectlyBehind=undefined;render.camDirectlyInFront=undefined;
      }
      cameraFade.alpha=255;cameraFade.value=255;cameraFade.fade(200,1,gameTimeMs);
      if(!checkpoint.terrain)hud.message('Your save point could not be loaded. You can explore from the starting street.');
      else if(storyStartupMessage)hud.message(storyStartupMessage,10000);
      else if(checkpoint.location.storyUnavailable)hud.message('Your location and stats loaded, but this checkpoint cannot resume the story.',10000);
      else hud.message('');
    }
    sound.update(render.camera.position, render.viewYaw, render.viewPitch);
    if(!paused&&!navigation?.open&&!arsenal.open)sound.nativeFrame(dt,()=>{
      const engine=sound.nativeEngine,alive=sim.player.health>0,cars=[...(fleet?.cars??[])],planes=[...(fleet?.planes??[])],bikes=[...(fleet?.bikes??[])],boats=[...(fleet?.boats??[])],trains=[...(fleet?.trains??[])];
      if(engine)engine.surfaceAudio=surfaceAudio?.byId;
      for(const unit of police?.units??[])if(!unit.car.occupied)unit.car.siren=unit.siren;
      const driven=fleet?.occupied;
      for(const car of cars){
        car.onDoorEvent??=(event,door)=>engine?.vehicle(car,car.modelId)?.addAudioEvent((event==='open'?AE.carBonnetOpen:AE.carBonnetClose)+door);
        // CAutomobile::BurstTyre's AE_TYRE_BURST.
        car.onTyreBurst??=()=>engine?.vehicle(car,car.modelId)?.addAudioEvent(AE.tyreBurst);
        car.onHydraulicSound??=event=>engine?.vehicle(car,car.modelId)?.addAudioEvent(event);
        car.takeAudioChangingGear??=()=>engine?.takeChangingGear(car)??false;
        // CPhysical::ApplyCollision reports: other cars as SURFACE_CAR, pedestrians as SURFACE_PED, world colliders by their COL surface.
        // CGlass::CarWindscreenShatters: the windscreen's panes fly off the car's glass quad.
        car.onWindscreenShatter??=(frame,moveSpeed)=>{
          const hit=sim.world.castRay(new RAPIER.Ray({x:frame.point[0],y:frame.point[2],z:-frame.point[1]},{x:0,y:-1,z:0}),20,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
          glass.generatePanesForWindow(PANE_TYPE.car,frame.point,frame.fwd,frame.right,moveSpeed,frame.center,0.1,false,false,2,true,gameTimeMs,hit?frame.point[2]-hit.timeOfImpact:frame.point[2]-2);
        };
        car.onCollision??=report=>{
          // CPhysical::ApplyCollision on a glass window: past the uproot limit it shatters, otherwise a blow over 50 cracks it.
          const window=glassWindowAt(report.other.handle);
          if(window){
            const intensity=report.impulse*car.assets.handling.values.mass,uproot=scenePropFor(report.other)?.uprootLimit??9999;
            if(uproot>=9999||intensity<=uproot){if(windowRespondsToSoftCollision(window.state,intensity))sound.nativeEngine?.collisions?.reportGlassCollisionEvent('hit',{x:report.point.x,y:-report.point.z,z:report.point.y});}
            else{const v=car.car.body.linvel();breakWindow(report.other.handle,intensity,[v.x/50,-v.z/50,v.y/50],[report.point.x,-report.point.z,report.point.y],false);}
          }
          const collisions=sound.nativeEngine?.collisions;if(!collisions)return;
          const otherCar=[...(fleet?.cars??[])].find(c=>c!==car&&report.other.parent()?.handle===c.car.body.handle);
          const ped=!otherCar&&pedestrians?.targets().some(t=>t.handle===report.other.handle);
          const other=otherCar?carCollider(otherCar):ped?{key:report.other.handle,surface:SURFACE.ped}:worldColliderSurface(report.other,importedScene?.sources,report.point,report.normal,material=>roadSurfaces?.records.get(material)?.frictionEffect==='SPARKS');
          if(other)collisions.reportCollision(carCollider(car),other,{x:report.point.x,y:-report.point.z,z:report.point.y},{x:report.normal.x,y:-report.normal.z,z:report.normal.y},report.impulse,1);
          // CPhysical::ApplyCollision's physical-against-physical branches report both ways, so the second report finds the
          // pair's one-shot and turns it into the scrape tail (GetCollisionSoundStatus matches the pair in either order).
          if(otherCar&&other)collisions.reportCollision(other,carCollider(car),{x:report.point.x,y:-report.point.z,z:report.point.y},{x:-report.normal.x,y:report.normal.z,z:-report.normal.y},report.impulse,1);
        };
      }
      for(const plane of planes)if(plane.splashReport){const p=plane.body.translation(),[x,y,z]=plane.splashReport;engine?.vehicleWaterSplash(plane,{x:p.x,y:-p.z,z:p.y},{x,y,z});plane.splashReport=undefined;}
      for(const car of cars)if(car.splashReport){const p=car.car.body.translation(),[x,y,z]=car.splashReport;engine?.vehicleWaterSplash(car,{x:p.x,y:-p.z,z:p.y},{x,y,z});car.splashReport=undefined;}
      for(const boat of fleet?.boats??[])if(boat.splashReport){const p=boat.body.translation(),[x,y,z]=boat.splashReport;engine?.vehicleWaterSplash(boat,{x:p.x,y:-p.z,z:p.y},{x,y,z});boat.splashReport=undefined;}
      for(const boat of fleet?.boats??[])if(boat.waveVolume>0){const p=boat.body.translation();engine?.collisions.reportBoatWaveHit(boat,{x:p.x,y:-p.z,z:p.y},boat.waveVolume);}
      // CAEFireAudioEntity per burning car and flame hazard.
      const fires:{key:object;at:{x:number;y:number;z:number}}[]=[];
      for(const car of cars)if(car.onFire){const p=car.car.body.translation();fires.push({key:car,at:{x:p.x,y:-p.z,z:p.y}});}
      for(const fire of weapons.fires.active)fires.push({key:fire,at:{...fire.position}});
      const audioCamera=nativeAudioCamera(render.camera,sim.player.position,render.scoped);
      const cityLin=rideVelocity;
      return {camera:audioCamera,
        vehicles:[...cars.map(car=>[car,car.modelId,worldCarAudioInput(car,alive,surfaceAudio?.byId)] as const),...bikes.map(bike=>[bike,bike.modelId,worldBikeAudioInput(bike,alive)] as const),...boats.map(boat=>[boat,boat.modelId,worldBoatAudioInput(boat,alive)] as const),...trains.map(train=>[train,train.modelId,worldTrainAudioInput(train,alive)] as const),...planes.map(plane=>[plane,plane.modelId,worldPlaneAudioInput(plane,alive,{accelerate:Number(input.down('KeyW')),brake:Number(input.down('KeyS'))})] as const)],
        weather:weatherStarted?{rain:weather.rain,windClipped:weather.windClipped,lightningDuration:weather.lightningDuration,noRain:cullNoRain(),outside:render.lighting.area===0,cameraZ:render.camera.position.y,
          city:{camPos:audioCamera.position,camRight:audioCamera.right,camForward:audioCamera.forward,playerPos:{x:sim.player.position.x,y:-sim.player.position.z,z:sim.player.position.y},inVehicle:!!ride,moveSpeed:cityLin?{x:cityLin.x/50,y:-cityLin.z/50,z:cityLin.y/50}:{x:0,y:0,z:0},
            los:cityLos}}:undefined,
        ambient:weatherStarted?{region:nativeWeatherRegion(render.camera.position.x,-render.camera.position.z),camera:{x:render.camera.position.x,y:-render.camera.position.z,z:render.camera.position.y},player:{x:sim.player.position.x,y:-sim.player.position.z,z:sim.player.position.y},foggynessSF:weather.foggynessSF}:undefined,
        fires:fires.map(f=>[f.key,f.at] as const),
        widescreen:!!mission?.runtime.game.widescreenOn,
        // The radio's: CClock's date and hour, a mission line playing (it ducks the radio) and the riots where CJ is.
        clock:{days:mission?.runtime.game.clock.days??1,month:mission?.runtime.game.clock.month??1,hours:Math.floor(sim.timeMinutes/60)%24},
        dialogue:sound.speechPlaying,
        laRiots:laRiotsActiveHere({x:sim.player.position.x,y:-sim.player.position.z,z:sim.player.position.y},CHEATS.isActive('riot'),laRiots),
        player:{weapon:weapons.inventory.selected,swimming:sim.player.swimming,onFoot:!driven&&!fleet?.occupiedPlane&&!carEntry.active,inVehicle:!!radioDriven,attacking:input.down('MouseFire')||input.down('ControlLeft')||input.down('ControlRight'),radio:radioModel!==undefined}};
    });
    hud.audioStatus(sound.status());
    const hudGame=mission?.runtime.game,flashOff=hudFlashOff(hudGame?.hudItemToFlash,gameFrameCounter);
    hud.update(sim,{
      maxHealth:hudGame?.playerInfo.maxHealth??100,maxArmour:hudGame?.playerInfo.maxArmour??100,
      flashOff,frame:gameFrameCounter,
    });
    // CGarages::PrintMessages, drawn by CHud::Draw each frame while its time runs.
    {const m=mission?.runtime.game.garageMessage.current(gameTimeMs);hud.garageMessage(m&&garageMessageText(m.id,m.number,m.number2));}
    // CHud::DrawVehicleName: TheText.Get of the model's game name (vehicles.ide's GXT key); the model name until the
    // text has loaded.
    const vehicleName=drivenVehicle&&(theText?theText.get(drivenVehicle.assets.vehicle.gameName):drivenVehicle.name);
    // CAEVehicleAudioEntity::TurnOnRadioForVehicle and StartRadio as the player takes a vehicle, StopRadio as he
    // leaves; the station's name shows (m_bDisplayStationName) unless it is the emergency channel.
    // A driver who dies or is arrested at the wheel turns it off at once (Service's PlayerAboutToExitVehicleAsDriver).
    // The vehicle itself is followed, so stepping from one car into another of its model restarts the radio, and
    // nothing is decided until the native engine has loaded.
    {const driven=sim.player.health>0&&!law.arrested?drivenVehicle:undefined;
     const model=driven?.modelId,engine=sound.nativeEngine,hour=Math.floor(sim.timeMinutes/60)%24;
     if(engine&&driven!==radioDriven){
      if(radioModel!==undefined)engine.stopRadio(elapsed*1000,hour,sim.weekDay);
      radioDriven=driven;
      radioModel=model!==undefined&&engine.startRadio(model,elapsed*1000,hour,sim.weekDay)?model:undefined;
      // A station queued behind widescreen belongs to the vehicle we just
      // left. Clear it on foot and on vehicles without a station (e.g. BMX).
      hud.radioName(radioModel!==undefined?engine.radioLabel:undefined);
     }}
    const radioVehicle=!!vehicleName;
    hud.names.setVehicleName(vehicleName);
    const checkpointPending=loadingCheckpoint();
    const openingPending=openingHoldAt!==undefined;
    // INTRO also polls models with WAIT 0 under a fully covered camera.
    // The clock keeps advancing there, so no blocking load owns the notice.
    if(!paused&&!checkpointPending&&!openingPending&&!modelLoad&&cameraFade.alpha===255&&hudGame?.modelRequests.pending)
     coveredModelWaitAt??=now;
    else coveredModelWaitAt=undefined;
    const loadingSince=modelLoad?.startedAt??coveredModelWaitAt;
    // Loading feedback is not a CMessages brief and must not consume a neighborhood title.
    hud.setLoadingNotice(loadingSince!==undefined&&now-loadingSince>OPENING_LOADING_MS?'Loading mission data…':
     checkpoint?.startedAt!==undefined&&now-checkpoint.startedAt>OPENING_LOADING_MS?'Loading your save point…':
     openingHoldAt!==undefined&&now-openingHoldAt>OPENING_LOADING_MS?(navigator.onLine===false?'No connection: San Andreas loads once the connection is back.':'Loading San Andreas…'):'');
    if(checkpointTitlePending&&started&&!checkpointPending&&cameraFade.alpha<255)checkpointTitlePending=false;
    // CPlaceName samples the live player or vehicle (iOS 0x10026bcec). The initial world position is still
    // provisional during a checkpoint transfer. CHud::SetZoneName also rejects automatic updates indoors.
    if(!paused&&!checkpointTitlePending&&!openingPending&&walkDemo&&render.lighting.area===0){
      hud.names.setZoneName(placeName.process(worldZones,nativePlayerOrRidePosition(),false));
    }
    if(hudGame?.areaName!==undefined){
      const key=hudGame.areaName;hudGame.areaName=undefined;
      // SET_AREA_NAME calls SetZoneName immediately after resolving its text (iOS 0x100205930).
      if(!checkpointPending)hud.names.setZoneName(key?gxtHudText(gxtText(key,key)):undefined,true);
    }
    // CHud::DrawAfterFade excludes aircraft occupants, cutscenes and DISPLAY_ZONE_NAMES off (iOS 0x1002b3aec).
    const areaNameOff=checkpointTitlePending||openingPending||playerRide() instanceof WorldPlane||!!cutscenes?.running||
     !!hudGame?.cutscene.running||hudGame?.displayAreaName===false;
    hud.zoneNameColour=gangWars?.zoneNameColour();
    hud.drawNames(simulatedMs,{
     paused,inVehicle:radioVehicle,widescreen:!!hudGame?.widescreenOn,areaNameOff,vehicleNameOff:hudGame?.displayVehicleName===false,
     cameraFade:cameraFade.alpha===255?'covered':cameraFade.fading?'moving':undefined,
     areaNameCanStart:(!hudGame?.playerIsOffTheMap&&hudGame?.displayHud!==false)||entryExits?.state===1||entryExits?.state===2,
    });
    hud.widescreen(!!hudGame?.widescreenOn);
    if(navigation?.open&&!mapAllowed())navigation.toggle(false);
    hud.displayHud(hudGame?.displayHud??true);
    {const camera=mission?.runtime.game.camera;render.scriptNearClip=camera?.useNearClipScript?camera.nearClipScript:undefined;}
    const mapOffset=entryExits?.stack.length&&render.lighting.area!==0?entryExits.mapOffset():undefined;
    const missionBlips=navigation&&mission?mission.radarBlips(mapOffset):[];
    // CMessages::Display hands the front of each queue to the HUD: the
    // brief to the subtitle line, STYLE_MIDDLE and STYLE_WHITE_MIDDLE to their big messages, and CHud's help message.
    // The other styles go through CHud's own clocks (nativeHudBigMessages).
    {const game=mission?.runtime.game;
     if(game&&!paused){
      const text=scriptMessageText;
      // The player can reach a shop marker before its five-second instruction
      // expires. Retire only that instruction when the counter takes control.
      // Leave the queue intact for Brief, dialogue and purchase feedback.
      const queued=game.messages.briefs[0];
      const atCounter=game.miniGameInProgress||game.menus.numInUse>0;
      const brief=atCounter&&(queued?.key==='INT2_9'||queued?.key==='INT2_13')?undefined:queued;
      const radar=display.radarMode!=='off'&&game.displayRadar!==false;
      // INTRO1 clears Ryder's warning when the other companion is near,
      // even if Ryder is frozen outside streaming range. With no bike
      // heading, regroupInstruction only accepts an actual hold.
      const withdrawn=game.messages.withdrawnKey;
      hud.setCompanionNotice(!brief&&withdrawn&&!game.widescreenOn&&!game.cutscene.running&&mission?.playerControl&&sim.player.health>0
       ?regroupInstruction(withdrawn,missionBlips,sim.player.position,radar):undefined);
      const regroup=brief&&regroupInstruction(brief.key,missionBlips,sim.player.position,radar,
       touch&&fleet?.occupiedBike?sim.player.heading:undefined);
      const briefKey=brief?`${brief.key}|${brief.createdAt}|${regroup??''}`:'';
      if(briefKey!==shownScript.brief){
       if(brief)hud.message(regroup??text(brief),brief.visibleTime);
       else if(shownScript.brief)hud.message('',0);
       shownScript.brief=briefKey;
      }
      for(const [style,show] of [[0,(t:string,ms:number)=>hud.bigMessage(t,'',ms)],[2,(t:string,ms:number)=>hud.whiteMiddleMessage(t,ms)]] as const){
       const big=game.messages.big[style][0],key=big?`${big.key}|${big.createdAt}`:'';
       if(key!==shownScript.big[style]){if(big)show(text(big),big.visibleTime);shownScript.big[style]=key;}
      }
      // CMessages::Display's SetBigMessage for every other style, then CHud::Draw and DrawAfterFade's drawing of them.
      game.messages.onClearBigMessage??=style=>hudBigMessages.clear(style);
      for(let style=1;style<game.messages.big.length;style++){if(style===2)continue;const big=game.messages.big[style][0];hudBigMessages.set(style,big?text(big):'');}
      // CHud::Draw: with no STYLE_MIDDLE message up, CMenuSystem::Process draws the script's menus (the ones not current
      // dimmed) and moves the current one's highlight from the pad.
      // CAudioEngine::ReportMissionAudioEvent: at a point, or following the ped, car or object it names.
      // One physical per entity, so a handler can stop the sounds it started at the same one.
      const missionPhysical=(owner:import('./simulation/ScmMission').ScmMission,kind:string,handle:number)=>{
        const key=`${kind}:${handle}`;let physical=missionAudioEntities.get(key);
        if(!physical){
          if(missionAudioEntities.size>64)for(const [k,p] of missionAudioEntities)if(!p.position())missionAudioEntities.delete(k);
          physical={position:()=>owner.audioEntityPosition(kind,handle)};missionAudioEntities.set(key,physical);
        }
        return physical;
      };
      game.missionAudio.onReport??=(event,at)=>{
        if(sound.nativeEngine)sound.nativeEngine.scriptAudio.ambience??=ambience;
        if(!('kind' in at)){sound.missionAudioEvent(event,{position:{x:at.x,y:at.y,z:at.z}});return;}
        const owner=mission;if(!owner?.audioEntityPosition(at.kind,at.handle))return;
        const physical=missionPhysical(owner,at.kind,at.handle),ped=owner.audioPed(at.kind,at.handle);
        sound.missionAudioEvent(event,ped?{physical,ped}:{physical});
      };
      // SET_MISSION_AUDIO_POSITION and the attach commands: the slot's link follows the same physical a report would.
      game.missionAudio.onPlace??=(slot,at)=>{
        if(!at){sound.missionAudioAt(slot);return;}
        if(!('kind' in at)){sound.missionAudioAt(slot,{position:{...at}});return;}
        const owner=mission;if(owner)sound.missionAudioAt(slot,{physical:missionPhysical(owner,at.kind,at.handle)});
      };
      {const menus=game.menus,draws:import('./ui/nativeHudMenus').MenuDraw[]=[];
       const covered=!!game.messages.big[0][0];
       if(menus.numInUse&&!covered){
        const paintColour=(index:number)=>fleet?.paintColour(index)??[0,0,0] as const;
        const menuText=(key:string,first:number,second:number)=>gxtHudText(insertNumbers(gxtText(key,key),first,second));
        for(let id=0;id<menus.menus.length;id++){const menu=menus.menus[id];if(menus.inUse[id]&&menu&&id!==menus.currentMenuInUse)draws.push(layoutMenu(menu,false,menuText,paintColour));}
        const current=menus.menus[menus.currentMenuInUse];if(menus.inUse[menus.currentMenuInUse]&&current)draws.push(layoutMenu(current,true,menuText,paintColour));
       }
       hud.menus(draws);}
      hud.bigMessages(hudBigMessages.draw(Math.max(0,gameTimeMs-hudBigMessagesClock),elementSize(hud.element).width||innerWidth,game.drawOddJobTitleBeforeFade,()=>{
       hud.names.hideZoneName();game.help.set(undefined,true,false,false,game.messages);}));
      hud.missionTitleShowing=hudBigMessages.missionTitleShowing;hudBigMessagesClock=gameTimeMs;
      // Each set is drawn afresh, the same text included; a stat update's "+" or "-" is drawn by displayStatUpdate itself.
      // INTRO clears the brief queue on mounting, leaving the instruction to get on the bike in the help box.
      if(fleet?.occupiedBike&&game.help.message==='HELP21')game.help.set(undefined,true,false,false,game.messages);
      const help=game.help.message,revision=game.help.revision;hud.helpBoxWidth(game.help.boxWidth);
      // On a touch screen a script menu's help names the menu's own buttons: a menu coming or going reads the help
      // shown again with the names it now has.
      {const menuUp=!!touch&&game.menus.numInUse>0;if(menuUp!==namingMenu){namingMenu=menuUp;setControlNaming({menu:menuUp});hud.refreshHelp();}}
      if(revision!==shownScript.helpRevision){
       if(!game.help.statId){
        const [key,number]=help.split('#');
        hud.help(help?()=>gxtHudText(number!==undefined?insertNumbers(gxtText(key,key),Number(number)):gxtText(key,key)):'',game.help.permanent?1e9:game.help.quick?3000:5000);
       }
       shownScript.help=help;shownScript.helpRevision=revision;
      }
     }}
    syncPlayerControls();
    const fadeHeld=checkpointPending||openingPending;
    const fadeColour=hudGame?.fadeColour;
    if(fadeColour)hud.fadeColour(fadeColour.red,fadeColour.green,fadeColour.blue);
    hud.drawCameraFade(fadeHeld?255:cameraFade.value,fadeHeld||cameraFade.direction===0&&(cameraFade.fading||cameraFade.value>0));
    {const game=mission?.runtime.game,shown=game&&!paused&&!game.messages.big[0][0];
     scriptText.draw(shown?{lines:game.introText.lines,count:game.introText.count,rectangles:game.introRectangles.rectangles,rectangleCount:game.introRectangles.count,sprites:game.introRectangles.spriteBindings}:undefined,
      (key,first,second)=>gxtHudText(insertNumbers(gxtText(key,key),first,second),true),elementSize(hud.element).width||innerWidth,elementSize(hud.element).height||innerHeight,Math.min(2,devicePixelRatio||1));}
    // CCredits::Render: while the credits go and no menu is up (game time stops under the pause menu too).
    {const credits=mission?.runtime.game.credits;
     hud.credits(credits?.going&&!paused?credits.render(gameTimeMs):undefined,()=>CREDIT_LINES.map(line=>({...line,text:gxtHudText(CREDITS_IOS_TEXT[line.key]??gxtText(line.key,line.key))})));}
    {const shown=mission&&!paused?mission.onscreenDisplay():undefined,label=(key:string)=>key?gxtHudText(gxtText(key,key)):'';
     hud.missionTimers(shown&&{clock:shown.clock&&{text:shown.clock.text,label:label(shown.clock.key)},counters:shown.counters.map(c=>({text:c.text,label:label(c.key),type:c.type,value:c.value,colour:HUD_COLOURS[c.colour]??HUD_COLOURS[3]}))});}
    // CTheZones::Update, while the game runs: the map squares the player has explored, which fog the frontend map.
    {const game=mission?.runtime.game;
     if(!paused&&!navigation?.open&&!arsenal.open)progression.zones.update(gameTimeMs,sim.player.position.x,-sim.player.position.z,render.lighting.area===0,!!game?.playerIsOffTheMap);
     if(navigation){navigation.zones=progression.zones;navigation.placeAt??=(x,y)=>worldZones?zoneText(worldZoneAt(worldZones,[x,y,sim.player.position.y]).textLabel):undefined;navigation.hideMapBlips=!!(game?.hideAllFrontEndMapBlips||game?.playerIsOffTheMap);}}
    navigation?.setZoneOverlays((gangWars?.zoneOverlays(elapsed*1000)??[]).map(o=>({x1:o.zone.min[0],z1:-o.zone.max[1],x2:o.zone.max[0],z2:-o.zone.min[1],colour:`rgba(${o.colour[0]},${o.colour[1]},${o.colour[2]},${(o.colour[3]/255).toFixed(3)})`})));
    // The script's own blips join the browser's: CRadar's table, drawn where the things it names are.
    if(navigation)navigation.streetOffset=mapOffset;
    navigation?.setLiveBlips([...missionBlips,...(gangWarBlip&&gangWarBlip.visible?[{x:gangWarBlip.position.x,z:-gangWarBlip.position.y,sprite:attackBlipSprite(gangWarBlip.gang)}]:[]),...(pedestrians?.attackWavePositions()??[]).map(p=>{const c=GANG_COLOURS[p.gang??0]??[255,255,255];return {x:p.x,z:p.z,colour:`rgb(${c[0]},${c[1]},${c[2]})`,size:2};}),
     // The drive-by car's driver: a char blip in the gang's colour, scale 3, cleared with his death.
     ...(driveby?.waveDrivers()??[]).map(d=>{const c=GANG_COLOURS[d.gang]??[255,255,255];return {x:d.position.x,z:d.position.z,colour:`rgb(${c[0]},${c[1]},${c[2]})`,size:3};})]);
    const allowRadarOverlays=!paused&&!navigation?.open&&!arsenal.open&&!hudGame?.widescreenOn&&!hudGame?.cutscene.running&&hudGame?.displayRadar!==false;
    // CPad::GetDisplayVitalStats uses the held shoulder button. Its down edge
    // still belongs to CollectPickupJustDown, independently of this display.
    const showVitals=!!mission?.displayVitalStatsButton&&(input.down('Tab')||input.down('VitalStats'))&&
     allowRadarOverlays&&
     !playerControlsDisabled()&&!remoteMode()&&!playerRide()&&!playerPassenger&&!(fleet&&[...fleet.trains].some(t=>t.occupied))&&
     !weapons.aiming&&sim.player.health>0&&!law.arrested;
    // CHud::Draw checks the radar and widescreen gates after the scripts have
    // run. A trip can remain available while its touch target is off screen.
    const showTrip=allowRadarOverlays&&!showVitals&&gameLogic.skipCanBeActivated(skipWorld);
    if(showTrip&&!tripSkipHelpShown)hud.help(()=>gxtHudText(gxtText('SKIP_1','')),5000);
    if(allowRadarOverlays)tripSkipHelpShown=showTrip;
    hud.tripSkip(showTrip,showTrip?gxtHudText(gxtText('FEC_TSK','TRIP SKIP')):'');
    vitalStats.show(showVitals?hudGame?.stats:undefined);
    if(navigation){navigation.indoors=render.lighting.area!==0;navigation.showRadar(!showVitals&&hudGame?.displayRadar!==false,!paused&&!hudGame?.widescreenOn,flashOff===HUD_ITEM.radar);}
    if(navigation?.open&&!draw)navigation.updateHeld();
    else navigation?.update(fleet?.remoteVehicle?sim.worldFocus:sim.player.position,fleet?.remoteVehicle?.heading()??sim.player.heading,
      // CRadar: the camera looks along viewYaw + pi; the range follows the vehicle's speed, or a plane's altitude (not a
      // helicopter's or the Vortex's, which go by speed).
      (()=>{const plane=ride instanceof WorldPlane?ride:undefined,body=rideBody,v=rideVelocity;
        // CHud::DrawRadar: the ring for planes other than the Vortex, the altimeter for every plane and heli and a parachute.
        const vortex=plane?.modelId===539,q=plane?.body.rotation();
        const ring=plane&&q&&!plane.helicopter&&!vortex?Math.PI-Math.atan2(-2*(q.x*q.y+q.w*q.z),1-2*(q.x*q.x+q.z*q.z)):undefined;
        // The altimeter's test is IsSubPlane() || IsSubHeli() && not the Vortex, and the Vortex is a plane: it gets one.
        const altitude=plane?plane.body.translation().y:weapons.inventory.selected===46?sim.player.position.y:undefined;
        // CRadar::DrawMap takes the script's RadarZoomValue off the on-foot range.
        const zoom=mission?.runtime.game.radarZoom??0,range=radarRange({inVehicle:!!body,remote:remoteMode(),plane:!!plane&&!plane.helicopter&&!vortex,speed:v?Math.hypot(v.x,v.y,v.z)/50:0,altitude:body?.translation().y});
        // CRadar::DrawRadarMap's plane horizon: atan2(-forward.z, up.z) of the plane (not a helicopter or the Vortex).
        let horizon:number|undefined;
        if(plane&&q&&!plane.helicopter&&!vortex){const r=new Quaternion(q.x,q.y,q.z,q.w),fy=new Vector3(0,0,-1).applyQuaternion(r).y,uy=new Vector3(0,1,0).applyQuaternion(r).y;horizon=Math.atan2(-fy,uy);}
        return {viewHeading:render.viewYaw+Math.PI,range:(!body||remoteMode())&&zoom?range-zoom:range,ring,altitude,zoomed:zoom!==0,horizon};})());
    if(perfOverlay){
      perfFrameMs = perfFrameMs === 0 ? dt*1000 : perfFrameMs*0.9 + dt*1000*0.1;
      if(now - perfLastUpdate > 500){
        perfLastUpdate = now;
        const info=render.renderer.info;
        perfOverlay.textContent=`frame ${perfFrameMs.toFixed(1)}ms · tick ${clock.tick} · draws ${info.render.calls} · tris ${(info.render.triangles/1000).toFixed(0)}k · geoms ${info.memory.geometries} · tex ${info.memory.textures}`;
      }
    }
  }
  let sessionCharacterChannel: BroadcastChannel | undefined;
  if (import.meta.env.DEV) {
    const token = crypto.randomUUID();
    const channel = new BroadcastChannel(`character-session-${token}`);
    sessionCharacterChannel = channel;
    const workshop = hud.element.querySelector<HTMLAnchorElement>('#character-workshop')!;
    workshop.href = `${import.meta.env.BASE_URL}models.html?characterTarget=${encodeURIComponent(token)}`;
    workshop.hidden = false;
    channel.onmessage = ({data}) => {
      if (!alive || data?.type !== 'character' || typeof data.requestId !== 'string') return;
      try {
        render.installCharacter(data.source);
        pause();
        hud.menuMessage('Local character installed. Resume to test it.');
        channel.postMessage({type:'installed',requestId:data.requestId});
      } catch(error) {
        channel.postMessage({type:'failed',requestId:data.requestId,error:error instanceof Error ? error.message : 'Character installation failed.'});
      }
    };
  }
  let characterChannel: BroadcastChannel | undefined;
  let characterTestStatus = 'Waiting for the local character…';
  let characterTestWarnings = '';
  const refreshCharacterTestMenu = () => {
    playUnavailable = !importedScene || !render.nativeCharacter;
    updatePlayButton();
    hud.menuMessage(characterTestStatus + characterTestWarnings);
  };
  if (characterToken) {
    refreshCharacterTestMenu();
    characterChannel = new BroadcastChannel(`character-test-${characterToken}`);
    characterChannel.onmessage = ({ data }) => {
      if (data.type !== 'character') return;
      try {
        render.installCharacter(data.source);
        characterTestStatus = 'Local locomotion clip ready. Assigned idle, walk and run clips follow movement and Shift; unassigned actions have no native animation.';
        if (importedScene) refreshCharacterTestMenu();
        characterChannel?.postMessage({ type: 'installed' }); characterChannel?.close();
      } catch (error) {
        characterTestStatus = error instanceof Error ? error.message : 'Character installation failed.';
        refreshCharacterTestMenu();
      }
    };
    characterChannel.postMessage({ type: 'ready' });
  }
  let sceneChannel: BroadcastChannel | undefined;
  let staticWorld:StaticWorldProvider|undefined;
  let installingScene = false;
  let flightTransfer:(TerrainTransferRequest&{modelId:number;resolve:()=>void;reject:(reason:unknown)=>void})|undefined;
  type TerrainUpdate={ parts: import('./assets/scene').ScenePart[]; timecycleBoxes?: import('./assets/timecycleBoxes').TimecycleBox[]; preferredSpawn?: {x:number;z:number}; preservePosition?:boolean;followId?:number;datasetIdentity?:string;
    scriptView?:import('./assets/sceneRegion').SceneRegion['scriptView'];
    emptyExterior?:boolean;
    /** Install behind a black screen for an entry exit: no menu, and the caller places the player. */
    keepPlayer?:boolean;
    /** Support checks that missed so far, and when the next attempt may run (see replaceWalkTerrain). */
    supportRetries?:number;retryAt?:number;
    /** What the window message carried, for the dev state. */
    transfer?:{payloadBytes:number;resident:number};
    /** Model instances and new colliders built ahead over several frames (InstalledNativeScene.prebuild). */
    prebuilt?:import('./simulation/nativeScene').PrebuiltWindow;prebuiltMs?:number;latencyMs?:number;workerMs?:number;timings?:Record<string,number> };
  /** The next window's pre-build in progress: stepped a few milliseconds per frame, then committed. */
  let pendingPrebuild:{data:TerrainUpdate;job:import('./simulation/nativeScene').PrebuildJob;ms:number}|undefined;
  const PREBUILD_BUDGET_MS=4;
  /** Resident parts came without their payload: put the copies the current window holds back, once per message. */
  function prepareWindow(data:TerrainUpdate){
    if(data.transfer)return;
    let payloadBytes=0;const seenBuffers=new Set<ArrayBufferLike>();
    for(const part of data.parts){for(const g of part.model.geometries)for(const a of [g.positions,g.normals,g.colors,g.nightColors,g.indices,g.materialIds,...g.uvs])if(a&&!seenBuffers.has(a.buffer)){seenBuffers.add(a.buffer);payloadBytes+=a.byteLength;}for(const t of part.textures)for(const m of t.mips)if(!seenBuffers.has(m.data.buffer)){seenBuffers.add(m.data.buffer);payloadBytes+=m.data.byteLength;}}
    data.transfer={payloadBytes,resident:data.parts.filter(p=>p.resident).length};
    const held=new Map(residentModels);for(const [key,model] of importedScene?.retiredModels()??[])if(!held.has(key))held.set(key,model);
    const missingResident=rehydrateResidentParts(data.parts,held);
    if(missingResident.length)throw new Error(`Resident models missing from the current window: ${missingResident.slice(0,3).join(', ')}.`);
    if(data.datasetIdentity===buildingSwapDataset)data.parts=buildingSwaps.apply(data.parts);
  }
  function swapWorldBuildingModel(point:{x:number;y:number;z:number},radius:number,from:number|string,to:number|string){
    // A prepared window owns a snapshot of the old models. Finish it first; every later message receives the
    // new override in prepareWindow, before its visual and collision prebuild starts.
    if(!importedScene||installingScene||pendingPrebuild||pendingFollowingData||!scriptObjectViews)throw new ScmEntityPending('building terrain');
    const definitions=localObjectDefs??resolvedObjectDefs;
    if(!definitions)throw new UnsupportedScmCommand(-1,0x3b6,'SWAP_NEAREST_BUILDING_MODEL','OBJECT.DAT classification is unavailable');
    const candidate=closestBuildingForSwap(sceneBuildings(importedScene.parts,definitions),point,radius,from);if(!candidate)return;
    const key=typeof to==='string'?to.toLowerCase():to;
    let loaded=buildingModels.get(key);
    if(!loaded){
      loaded={};buildingModels.set(key,loaded);
      const present=importedScene.parts.find(p=>typeof to==='number'?p.definition?.id===to:p.name.toLowerCase()===key);
      if(present)loaded.part=present;
      else{const state=loaded;void scriptObjectViews.sceneModelPart(to).then(part=>{if(part)state.part=part;else state.error=`Missing building model ${to}`;},error=>{state.error=String(error);});}
    }
    if(loaded.error)throw new UnsupportedScmCommand(-1,0x3b6,'SWAP_NEAREST_BUILDING_MODEL',loaded.error);
    if(!loaded.part)throw new ScmEntityPending(`building model ${to}`);
    // Keep the old clump/COL for a later restoration even after its last instance leaves this window.
    const original=importedScene.parts.find(p=>p.placements.some((_,i)=>buildingPlacementKey(p,i)===candidate.key));
    if(original){buildingModels.set(original.name.toLowerCase(),{part:original});if(original.definition)buildingModels.set(original.definition.id,{part:original});}
    const dataset=importedScene.datasetIdentity,swaps=dataset===buildingSwapDataset?buildingSwaps:new NativeBuildingSwaps();
    const target=loaded.part,parts=replaceSceneBuildingModels(importedScene.parts,new Map([[candidate.key,target]])),rollback=swaps.stage(candidate,target);
    try{importedScene=importedScene.replace(parts,undefined,importedScene.datasetIdentity);}catch(error){rollback();throw new UnsupportedScmCommand(-1,0x3b6,'SWAP_NEAREST_BUILDING_MODEL',String(error));}
    buildingSwaps=swaps;buildingSwapDataset=dataset;
    if(candidate.format==='text'&&target.definition&&original&&permanentObjectPlacements&&permanentObjectPlacements.datasetIdentity===importedScene.datasetIdentity){
      const index=original.placements.findIndex((_,i)=>buildingPlacementKey(original,i)===candidate.key),ref=original.sourceRefs?.[index];
      if(ref){
        const key=sourcePlacementKey(permanentObjectPlacements.datasetIdentity,ref.sourceName,ref.format,ref.index);
        const current=[...importedScene.objectSearchPlacements(target.definition.id)].find(placement=>placement.key===key);
        permanentObjectPlacements.replaceModel(ref.sourceName,ref.index,target.definition.id,current?.bounds);
      }
    }
    residentModels=residentModelsOf(parts);redrawHeld();reapplySmashedProps(importedScene);prunePropStates(importedScene);
  }
  /** The current follow request owns its reply deadline until the worker delivers the terrain. */
  let followRequest:{id:number;sentAt:number;replyTimeout?:ReturnType<typeof setTimeout>;scriptView?:TerrainUpdate['scriptView']}|undefined;
  /** Recent worker reply latency, which sets how far ahead the next window is centred. */
  let latencyEma=0;
  function acceptFollowingWindow(data:TerrainUpdate){
    const request=followRequest;
    if(!request||request.id!==data.followId||request.replyTimeout===undefined||!follower?.matches(request.id))return false;
    clearTimeout(request.replyTimeout);request.replyTimeout=undefined;
    data.workerMs=data.timings?.total;data.latencyMs=+(performance.now()-request.sentAt).toFixed(0);
    latencyEma=latencyEma?latencyEma*.6+data.latencyMs*.4:data.latencyMs;
    return true;
  }
  function scheduleWindow(data:TerrainUpdate){
    const automatic=data.followId!==undefined&&data.followId>0;
    if(automatic&&!acceptFollowingWindow(data))return;
    pendingPrebuild?.job.dispose();pendingPrebuild=undefined;
    let job:ReturnType<NonNullable<typeof importedScene>['prebuild']>=undefined;
    try{
      prepareWindow(data);
      job=automatic&&importedScene&&!installingScene?importedScene.prebuild(data.parts,data.datasetIdentity):undefined;
    }catch(error){
      if(automatic){failFollowing(data.followId!,error instanceof Error?error.message:String(error));return;}
    }
    if(job)pendingPrebuild={data,job,ms:0};else void replaceWalkTerrain(data);
  }
  function stepPrebuild(){
    const pending=pendingPrebuild;if(!pending)return;
    if(!follower?.matches(pending.data.followId!)){pending.job.dispose();pendingPrebuild=undefined;return;}
    if(!importedScene){failFollowing(pending.data.followId!,'The current terrain is unavailable.');return;}
    const started=performance.now();let prebuilt:TerrainUpdate['prebuilt'];
    try{
      const done=pending.job.step(PREBUILD_BUDGET_MS);pending.ms+=performance.now()-started;
      if(!done)return;
      prebuilt=pending.job.result();
    }catch(error){
      failFollowing(pending.data.followId!,error instanceof Error?error.message:String(error));return;
    }
    pendingPrebuild=undefined;
    void replaceWalkTerrain({...pending.data,prebuilt,prebuiltMs:+pending.ms.toFixed(1)});
  }
  /** A window whose support check missed while the game runs retries this often, this many times, then installs anyway. */
  const SUPPORT_RETRY_MS=150,SUPPORT_RETRY_LIMIT=4;
  const TERRAIN_INSTALL_TIMEOUT_MS=45000;
  class SupportRetry extends Error{}
  /** Windows installed where the support check still missed, for the dev state. */
  let supportOverrides=0,lastSupportMiss:string|undefined;
  let lastSwap:{ms:number;latencyMs:number;workerMs:number;timings:Record<string,number>;parts:number;placements:number;reusedPlacements:number;pooledModels:number;payloadMB:number;resident:number;prebuiltMs:number;stages:Record<string,number>}|undefined;
  /** The models the installed window holds, which the next request lets the worker leave out of its message. */
  let residentModels=new Map<string,ResidentModel>();
  let pendingFollowingData:TerrainUpdate|undefined;
  /** How far round CJ an interior's scene counts as having its collision in. */
  const INTERIOR_COLLISION_REACH=150;
  let follower:SceneRegionFollower|undefined;
  function discardFollowWindow(id?:number){
    if(followRequest&&(id===undefined||followRequest.id===id)){
      clearTimeout(followRequest.replyTimeout);followRequest=undefined;
    }
    if(pendingPrebuild&&(id===undefined||pendingPrebuild.data.followId===id)){
      pendingPrebuild.job.dispose();pendingPrebuild=undefined;
    }
    if(pendingFollowingData&&(id===undefined||pendingFollowingData.followId===id)){
      pendingFollowingData.prebuilt?.dispose();pendingFollowingData=undefined;
    }
  }
  function stopFollowingTerrain(){
    follower?.stop();discardFollowWindow();
  }
  // A worker can finish an old exterior window after an interior or a checkpoint has replaced the follower.
  // Keep request IDs unique across those changes while each follower counts its own requests.
  let followRequestId=0;
  const nextFollowRequestId=()=>++followRequestId;
  const createTerrainFollower=(region:SceneRegion)=>{
    stopFollowingTerrain();
    return new SceneRegionFollower(region,nextFollowRequestId);
  };
  let installedScriptView:TerrainUpdate['scriptView'];
  // CColStore::HasCollisionLoaded: inside the installed window or its fixed-camera scene. In an interior nothing
  // follows and the scene is the interior alone, so only its own neighbourhood is in (Sweet's car outside the pizza place is not);
  // with no window following outside, everything counts. A script's waiting car or ped asks it.
  sim.collisionLoaded=(x,z)=>sceneCoversCollision(x,z)||requestedCollision.covers(x,z,importedScene);
  sim.holdVehicleForScene=(at,playersVehicle)=>{
    if(playersVehicle&&render.lighting.area!==playerAreaCode)return true;
    // INTRO1A is directly above the exterior street, roughly 1,000 m up.
    if(render.lighting.area!==0&&interiorCentre)return Math.abs(at.y-interiorCentre.z)>SCRIPT_INTERIOR_DOOR_HEIGHT||
      Math.hypot(at.x-interiorCentre.x,at.z+interiorCentre.y)>=INTERIOR_COLLISION_REACH;
    return sim.collisionLoaded?.(at.x,at.z)===false;
  };
  function sceneCoversCollision(x:number,z:number){
    const view=installedScriptView;
    if(view&&render.lighting.area===0&&Math.hypot(x-view.x,z+view.y)<view.radius)return true;
    if(follower?.snapshot().enabled)return follower.covers({x,z});
    if(render.lighting.area!==0)return Math.hypot(x-sim.player.position.x,z-sim.player.position.z)<INTERIOR_COLLISION_REACH;
    return true;
  }
  /** The interior window's centre (native x, y), where its door or save put the player; none outside. */
  let interiorCentre:{x:number;y:number;z:number}|undefined;
  let scriptInteriorBounds=new Float64Array();
  /** CGame::currArea as last seen, and a script teleport of the player since the scene was last checked. */
  let lastScriptArea=0,scriptSceneDirty=false;
  let lastScriptSceneProbe:{scene:typeof importedScene;area:number;x:number;y:number;z:number}|undefined;
  /** How near one of the area's doors (across, and up or down) a script's point counts as inside that interior. */
  const SCRIPT_INTERIOR_DOOR_REACH=100,SCRIPT_INTERIOR_DOOR_HEIGHT=50;
  function scriptInteriorAt(area:number,point:{x:number;y:number;z:number}){
    if(!area||area===13)return false;
    return scriptPointHasInterior(scriptInteriorBounds,area,point,SCRIPT_INTERIOR_DOOR_REACH,SCRIPT_INTERIOR_DOOR_HEIGHT)||
      !!entryExits?.pool.some(e=>{
        if(e.area!==area)return false;
        const [x,y,z]=entryExitPosition(e);
        return Math.hypot(x-point.x,y-point.y)<SCRIPT_INTERIOR_DOOR_REACH&&Math.abs(z-point.z)<SCRIPT_INTERIOR_DOOR_HEIGHT;
      });
  }
  // The original's world is one, its interiors standing high over the map, and CStreaming loads what CGame::currArea
  // names round the player wherever a script puts him (its LOAD_SCENE waits for that). The browser's scene is one
  // window, the outside world or one interior's neighbourhood: a script that sets the area visible and teleports CJ out
  // of an interior (INTRO2 taking him out of the pizza place to Sweet's car) or into one swaps the window as a save
  // point's is swapped, the step held until it is in. Left in the interior's window, the street had no collision and
  // Sweet's car waited for it for ever.
  // A door or nearby IPL content in the requested area establishes an interior. The height test keeps the street
  // under CJ when a house cutscene sets its area while he waits outside (SWEET1B's opening).
  function scriptSceneTransfer(){
    const game=mission?.runtime.game;if(!game)return;
    if(game.currentArea!==lastScriptArea){lastScriptArea=game.currentArea;scriptSceneDirty=true;}
    // A loaded cutscene holds its own window; the script's area and teleports are looked at once it is cleared.
    if(cutscenes&&cutscenes.state!=='none'){scriptAreaHold=false;return;}
    if(!staticWorld||!importedScene||interiorTransfer||savedTransfer||flightTransfer||sim.deathRemaining>0){scriptAreaHold=false;return;}
    if(scriptScenePreparation&&!scriptScenePreparation.ready)return;
    const current=sim.player.position;
    // A vehicle warp can move CJ after the area command, and a cutscene return can replace a just-loaded window.
    if(game.currentArea!==0||importedScene.area!==0){
     const old=lastScriptSceneProbe;
     if(!old||old.scene!==importedScene||old.area!==game.currentArea||Math.hypot(current.x-old.x,current.y-old.y,current.z-old.z)>1){
      lastScriptSceneProbe={scene:importedScene,area:game.currentArea,...current};scriptSceneDirty=true;
     }
    }else lastScriptSceneProbe=undefined;
    if(!scriptSceneDirty){scriptAreaHold=false;return;}
    const want=game.currentArea,p=sim.player.position,here={x:p.x,y:-p.z},height=p.y;
    // A scripted exit can land on the street directly underneath the room.
    const elsewhere=importedScene.area!==0&&(!interiorCentre||
      Math.abs(height-interiorCentre.z)>SCRIPT_INTERIOR_DOOR_HEIGHT||
      Math.hypot(here.x-interiorCentre.x,here.y-interiorCentre.y)>INTERIOR_COLLISION_REACH);
    const inside=scriptInteriorAt(want,{...here,z:height});
    const area=inside&&(importedScene.area!==want||elsewhere)?want:!inside&&elsewhere?0:undefined;
    if(area===undefined){scriptSceneDirty=false;scriptAreaHold=false;return;}
    // CJ has already moved. A prior outdoor installation must finish before this transfer can start,
    // but gravity must not carry him through the still-unloaded interior meanwhile.
    if(installingScene){scriptAreaHold=true;return;}
    scriptSceneDirty=false;scriptAreaHold=false;
    stopFollowingTerrain();
    // A script can take the player from an interior straight into an aircraft over the sea.
    requestLiveTerrain({kind:'script',...here,z:height,heading:sim.player.heading,quiet:true,script:true,area,failures:0,
      allowEmptyExterior:area===0&&height>40&&!!playerAircraft()});
  }
  /** LoadCutSceneFile processes the offset while the original road is still
   * present. Set the player out before asking the streamer for a different
   * street (PC CutsceneMgr.cpp, mobile 0x1002e765c–0x1002e76d8). */
  function leaveVehicleForCutscene(){
    const ride=playerRide();
    if(!ride)return;
    passengerExitPending=false;
    if(driverWeaponLocked)driverWarpedOut=true;
    if(playerPassenger){
      if(!leavePassengerSeat(false,true))leavePassengerSeat();
    }else{
      bikeApproach=undefined;bikeMount.abandon();
      if(isScriptCar(ride))carEntry.abandon(ride);
      else{
        carEntry.cancel();
        ride.finishExit();
        if(ride.occupied)ride.finishExit({...sim.player.position});
      }
      ride.engineRunning=false;
    }
    const p=sim.player.position;
    sim.placePlayerFeet(p.x,p.y,p.z);
  }
  /** LoadCutSceneFile's CStreaming::LoadScene at the offset: the interior of the area the script has made visible round
   * it, or the street there. The window is asked for by cutsceneScene, between transfers; the step is held while it
   * comes in, as the original's load blocks. Outside, the terrain then follows the offset until the cutscene is cleared. */
  function requestCutsceneScene(offset:{x:number;y:number;z:number}){cutsceneFocus={...offset,area:mission?.runtime.game.currentArea??0};}
  /** Whether the installed window serves a point in an area: its interior round the point, or a street window over it. */
  function windowHolds(area:number,x:number,y:number){
    if(!importedScene)return false;
    return area?importedScene.area===area&&!!interiorCentre&&Math.hypot(x-interiorCentre.x,y-interiorCentre.y)<INTERIOR_COLLISION_REACH
     :importedScene.area===0&&(!follower?.snapshot().enabled||follower.covers({x,z:-y}));
  }
  /** Each frame, with no transfer on its way: a loaded cutscene's window round its offset; once none is loaded, the
   * window the first cutscene replaced, round the player again (DeleteCutsceneData's way back: CJ's house stands under
   * its interior, so the script's own area change alone would leave him over the interior's void). */
  function cutsceneScene(){
    if(!staticWorld||!importedScene||savedTransfer||savedTransferInstalling||interiorTransfer||flightTransfer||installingScene)return;
    if(scriptScenePreparation&&!scriptScenePreparation.ready)return;
    const state=cutscenes?.state??'none',loaded=state==='loading'||state==='loaded',f=cutsceneFocus,p=sim.player.position;
    let want:{x:number;y:number;z:number;area:number}|undefined;
    if(loaded&&f){if(f.area===0&&importedScene.area===0||windowHolds(f.area,f.x,f.y))return;want=f;cutsceneReturn??={area:importedScene.area};}
    else if(state==='none'&&cutsceneReturn){const back=cutsceneReturn;cutsceneReturn=undefined;const scripted=mission?.runtime.game.currentArea??0;
     const area=scriptPointHasInterior(scriptInteriorBounds,scripted,{x:p.x,y:-p.z,z:p.y})?scripted:back.area;
     if(windowHolds(area,p.x,-p.z))return;want={x:p.x,y:-p.z,z:p.y,area};}
    if(!want)return;
    stopFollowingTerrain();
    const transfer:SavedTerrainTransfer={...allocateTerrainTransfer(),kind:'cutscene',x:want.x,y:want.y,z:want.z,heading:sim.player.heading,
      quiet:true,script:true,cutscene:loaded?f:undefined,...(want.area?{area:want.area}:{})};
    savedTransfer=transfer;
    const prepared=takePreparedScriptScene(want);
    if(prepared){finishSavedTerrain(transfer,prepared.terrain,prepared.centre);return;}
    staticWorld.request(transfer.requestId,transferRegion(want));
    transfer.timer=setTimeout(()=>{
     if(savedTransfer!==transfer)return;
     savedTransfer=undefined;
     releaseTerrainTransfer(transfer);
     failCutsceneWindow(transfer,'The cutscene terrain did not load in time.');
    },TRANSFER_TIMEOUT_MS);
  }
  function failCutsceneWindow(transfer:NonNullable<typeof savedTransfer>,message:string){
    if(transfer.cutscene&&transfer.cutscene===cutsceneFocus)cutscenes?.fail(message);
    else hud.message(message);
    if(importedScene?.area===0)follower=createTerrainFollower({x:sim.player.position.x,y:-sim.player.position.z,radius:180,lodRadius:1000,includeCollisionBounds:true});
  }
  function cutsceneLoadState(player:CutscenePlayer){
    if(player.scriptState!=='loaded')return player.scriptState;
    const audio=mission?.runtime.game.cutsceneTrack;
    if(player.track>=0&&audio?.trackId===player.track){
      if(audio.preloadState==='loading')return 'loading';
      if(audio.preloadState==='unavailable'){
        player.audioUnavailable();
        return 'loading';
      }
    }
    return cutsceneSceneReady()?'loaded':'loading';
  }
  /** The cutscene's scene is in: no window on its way, and the installed one is its interior or a street window over
   * the offset. */
  function cutsceneSceneReady(){
    const f=cutsceneFocus;
    if(!f)return true; // No offset section means the current scene stays in use.
    if(!importedScene||savedTransfer||savedTransferInstalling||terrainPause)return false;
    return f.area?importedScene.area===f.area:importedScene.area===0&&(!follower?.snapshot().enabled||follower.covers({x:f.x,z:-f.y}));
  }
  /** Where the terrain follows: a street cutscene's offset while it is loaded, else the player. */
  const terrainFocus=()=>{const f=cutsceneFocus;return tripSkipTerrain??(f&&!f.area&&cutscenes&&cutscenes.state!=='none'?{x:f.x,y:f.z,z:-f.y}:sim.worldFocus);};
  function failFollowing(id:number,message:string){
    if(!follower?.finish(id,false))return;
    discardFollowWindow(id);
    // CStreaming never gives up on a sector: the follower re-requests the window after a backoff, holding the
    // player at the safety boundary meanwhile. Only a run of failures stops following and shows the menu.
    if(follower.snapshot().enabled){
      if(pendingScriptScene)follower.primeNext=true;
      console.warn(`Terrain window ${id} failed; retrying. ${message}`);return;
    }
    pause();menuBusy(false);
    hud.menuMessage(navigator.onLine===false?'No connection: this part of San Andreas has not been downloaded yet. The current area is still available; Resume once the connection is back.'
      :`${message} Automatic terrain loading stopped; the current area is still available. Resume to try loading again.`);
  }
  let observedIplGroups:NonNullable<typeof mission>['runtime']['game']['iplGroups']|undefined,observedIplRevision=-1;
  const scriptIplNames=(groups:typeof observedIplGroups)=>groups?[...groups].filter(([,state])=>state.requested).map(([name])=>name).sort():[];
  type ScriptScenePoint=NonNullable<SceneRegion['scriptView']>;
  type ScriptSceneLoad={point:ScriptScenePoint;thread:ScmThread;ip:number;empty?:boolean};
  type ScriptScenePreparation={
    point:ScriptScenePoint;wait?:Pick<ScriptSceneLoad,'thread'|'ip'>;
    area:number;z:number;ipls:readonly string[];ready:boolean;failures:number;
    request?:TerrainTransferRequest;retry?:ReturnType<typeof setTimeout>;terrain?:TerrainUpdate;
  };
  let scriptSceneLoadPoint:ScriptScenePoint|undefined,pendingScriptScene:ScriptSceneLoad|undefined;
  let fixedScriptSceneView:ScriptScenePoint|undefined;
  let scriptScenePreparation:ScriptScenePreparation|undefined;
  const SCRIPT_CAMERA_RADIUS=120,SCRIPT_CAMERA_LOD_RADIUS=600;
  function sameSceneDirection(a:SceneDirection|undefined,b:SceneDirection|undefined){
    return a?.heading===b?.heading&&a?.viewWindowX===b?.viewWindowX&&a?.height===b?.height&&a?.lodMultiplier===b?.lodMultiplier&&a?.hour===b?.hour;
  }
  function scriptSceneLoaded({point,empty}:Pick<ScriptSceneLoad,'point'|'empty'>){
    const view=installedScriptView;
    if(empty)return true;
    if(point.direction)return view?.x===point.x&&view.y===point.y&&sameSceneDirection(point.direction,view.direction);
    return !!follower?.covers({x:point.x,z:-point.y})||!!view&&Math.hypot(view.x-point.x,view.y-point.y)<view.radius;
  }
  function clearScriptScenePreparation(){
    releaseTerrainTransfer(scriptScenePreparation?.request);
    clearTimeout(scriptScenePreparation?.retry);
    scriptScenePreparation=undefined;
  }
  function requestScriptScenePreparation(preparation:ScriptScenePreparation){
    const {point,area,ipls}=preparation,request=allocateTerrainTransfer();
    preparation.request=request;
    request.timer=setTimeout(()=>failScriptScenePreparation(preparation,'The script scene did not load in time.'),TRANSFER_TIMEOUT_MS);
    staticWorld?.request(request.requestId,transferRegion({...point,area}),undefined,!area,
      {scriptIpls:ipls,scriptView:point.direction?point:undefined});
  }
  function failScriptScenePreparation(preparation:ScriptScenePreparation,message:string){
    if(scriptScenePreparation!==preparation)return;
    releaseTerrainTransfer(preparation.request);preparation.request=undefined;
    if(++preparation.failures>=REGION_FAILURE_LIMIT){
      pause();menuBusy(false);hud.menuMessage(`${message} Resume to retry the script scene.`);
      return;
    }
    preparation.retry=setTimeout(()=>requestScriptScenePreparation(preparation),REGION_RETRY_MS[preparation.failures-1]);
  }
  const currentScriptIpls=()=>scriptIplNames(mission?.runtime.game.iplGroups);
  function takePreparedScriptScene(target:{x:number;y:number;z:number;area?:number},allowEmptyExterior=false){
    const prepared=scriptScenePreparation,terrain=prepared?.terrain;
    if(!prepared||!terrain||prepared.area!==(target.area??0)||terrain.datasetIdentity!==importedScene?.datasetIdentity||
       terrain.emptyExterior&&!allowEmptyExterior||prepared.ipls.join('|')!==currentScriptIpls().join('|')||
       prepared.area&&Math.abs(target.z-prepared.z)>=SCRIPT_INTERIOR_DOOR_HEIGHT||
       Math.hypot(target.x-prepared.point.x,target.y-prepared.point.y)>transferRegion(target).radius/4)return;
    prepared.terrain=undefined;
    return {terrain,centre:prepared.point};
  }
  function loadScriptScene(x:number,y:number,z:number,thread?:ScmThread,heading?:number){
    const waiting=thread&&pendingScriptScene?.thread===thread&&pendingScriptScene.ip===thread.ip?pendingScriptScene:undefined;
    const staged=scriptScenePreparation;
    const stagedWait=thread&&staged?.wait?.thread===thread&&staged.wait.ip===thread.ip?staged:undefined;
    // iOS 0x100205624 converts the SCM heading from degrees before requesting the camera sectors.
    const direction=(waiting??stagedWait)?.point.direction??(heading===undefined?undefined:{heading:((heading%360)+360)%360,
      viewWindowX:windowedCameraProjection(render.camera.aspect,1,render.fov).viewWindowX,height:z,
      lodMultiplier:lodDistMultiplier(),hour:mission?.runtime.game.clock.hours??Math.floor(sim.timeMinutes/60)});
    if(scriptSceneLoadPoint?.x!==x||scriptSceneLoadPoint.y!==y||!sameSceneDirection(scriptSceneLoadPoint.direction,direction)){
      scriptSceneLoadPoint=(waiting??stagedWait)?.point??{x,y,radius:SCRIPT_CAMERA_RADIUS,direction};
    }
    if(!thread||!staticWorld||!importedScene||loadingCheckpoint()||sim.deathRemaining>0)return;
    const point=scriptSceneLoadPoint;
    if(stagedWait?.ready){stagedWait.wait=undefined;return;}
    const scriptArea=mission?.runtime.game.currentArea??0;
    const area=scriptInteriorAt(scriptArea,{x,y,z})?scriptArea:0;
    const following=follower?.snapshot();
    // An off-screen room or street is prepared separately from the installed scene. Its request can satisfy
    // the subsequent player or cutscene transfer without downloading the same window again.
    if(stagedWait||area||importedScene.area!==0){
      if(!stagedWait&&(direction?importedScene.area===area&&scriptSceneLoaded({point}):windowHolds(area,x,y)))return;
      const ipls=currentScriptIpls();
      if(!stagedWait){
        if(staged?.terrain&&staged.area===area&&staged.z===z&&staged.point.x===x&&staged.point.y===y&&
           staged.ipls.join('|')===ipls.join('|')&&staged.terrain.datasetIdentity===importedScene.datasetIdentity&&
           sameSceneDirection(staged.point.direction,direction))return;
        clearScriptScenePreparation();
        scriptScenePreparation={point,wait:{thread,ip:thread.ip},area,z,ipls,ready:false,failures:0};
        requestScriptScenePreparation(scriptScenePreparation);
      }
      terrainHold(true);
      throw new ScmScenePending();
    }
    if(!follower||!following?.enabled)return;
    if(scriptSceneLoaded(waiting??{point})){
      if(waiting)pendingScriptScene=undefined;
      return;
    }
    pendingScriptScene=waiting??{point,thread,ip:thread.ip};
    if(!waiting&&following.pending===null)follower.primeNext=true;
    terrainHold(true);
    throw new ScmScenePending();
  }
  function requestFollowingTerrain(afterScriptTeleport=false){
    if(loadingCheckpoint()||(!sceneChannel&&!staticWorld)||!importedScene)return;
    const preparation=scriptScenePreparation;
    if(preparation?.wait){
      const {thread,ip}=preparation.wait;
      if(!thread.terminated&&thread.ip===ip){if(!preparation.ready)return;}
      else if(preparation.ready)preparation.wait=undefined;
      else clearScriptScenePreparation();
    }
    if(pendingScriptScene&&(pendingScriptScene.thread.terminated||pendingScriptScene.thread.ip!==pendingScriptScene.ip||
       importedScene.area!==0))pendingScriptScene=undefined;
    const requestedScene=pendingScriptScene;
    if(staticWorld){
     follower?.setRadius(180,1000);
     const game=mission?.runtime.game,groups=game?.iplGroups,revision=game?.iplGroupsRevision??-1;
     const camera=game?.camera,anchor=scriptSceneLoadPoint;
     const fixed=game?.currentArea===0&&mission?.playerControl===false&&camera?.modeToGoTo===MODE_FIXED&&!camera.lookingAtPlayer;
     const fixedView=fixed&&anchor&&follower&&(anchor.direction||!follower.covers({x:anchor.x,z:-anchor.y}))&&
      Math.hypot(camera.fixedModeSource.x-anchor.x,camera.fixedModeSource.y-anchor.y)<anchor.radius?anchor:undefined;
     let view:TerrainUpdate['scriptView']=requestedScene?.point??fixedView;
     // CStreaming::Update (iOS 0x100175bac) requests scenery at the camera. Move the last rendered script pose's window
     // by half a radius at a time so a tracking shot can share each request across many frames.
     const source=game?.currentArea===0&&camera&&!camera.lookingAtPlayer&&render.fixedCamera===scriptFixedCamera?scriptFixedCamera?.position:undefined;
     const previous=staticWorld.scriptView,movingView=previous?.lodRadius!==undefined;
     if(!view&&source&&follower&&!follower.coversArea(source,SCRIPT_CAMERA_RADIUS+(movingView?SCRIPT_CAMERA_RADIUS/4:0))){
      view=movingView&&Math.hypot(source.x-previous.x,source.z+previous.y)<SCRIPT_CAMERA_RADIUS/2?previous:
       {x:source.x,y:-source.z,radius:SCRIPT_CAMERA_RADIUS,lodRadius:SCRIPT_CAMERA_LOD_RADIUS};
     }
     if(view!==previous){
      if(!fixed&&previous===anchor)scriptSceneLoadPoint=undefined;
      staticWorld.scriptView=view;
      // Keep an unused preload resident until movement. Reclaim a window when its fixed camera releases it.
      if(follower&&(view||previous!==anchor||previous===fixedScriptSceneView))follower.primeNext=true;
     }
     fixedScriptSceneView=view===fixedView?fixedView:undefined;
     if(groups!==observedIplGroups||revision!==observedIplRevision){
      const names=scriptIplNames(groups);
      requestedCollision.setScriptIpls(names);
      if(names.join('|')!==staticWorld.scriptIpls.join('|')){
       if(staticWorld.scriptIpls.includes('truthsfarm')&&!names.includes('truthsfarm'))mapFireDamage.clear();
       staticWorld.scriptIpls=names;
       if(follower)follower.primeNext=true;
      }
      observedIplGroups=groups;observedIplRevision=revision;
     }
    }
    if(follower)follower.leadSeconds=Math.min(4,Math.max(2,latencyEma/1000+.8));
    const eligible=(!!tripSkipTerrain||playerMayTakeTerrain())&&sim.deathRemaining===0&&importedScene.area===0;
    // An aircraft well above the ground needs no collision under it: it flies on while the windows catch up, and
    // the hold only applies when it comes down into terrain that is not there yet.
    const airborne=!!fleet?.controlledPlane&&fleet.controlledPlane.altitude>40;
    const focus=terrainFocus(),focused=focus!==sim.player.position;
    // The published worker accepts a newer follow request while it reads an old one. The workshop provider is serial.
    const obsolete=afterScriptTeleport&&eligible&&staticWorld?follower?.discardPendingOutside(focus):undefined;
    if(obsolete!==undefined)discardFollowWindow(obsolete);
    if(!paused&&eligible&&!airborne&&(follower?.needsPause(focus)||obsolete!==undefined&&!follower?.covers(focus)))terrainHold(true);
    if(terrainPause){
      const following=follower?.snapshot();
      // An interior transfer can replace an outdoor window while its follower holds the simulation.
      const interiorReady=!following&&importedScene.area!==0&&!savedTransfer&&!savedTransferInstalling&&!interiorTransfer;
      // An outdoor window is ready once it covers the player or the player is clear to fly.
      const exteriorReady=following?.enabled===true&&(!requestedScene||scriptSceneLoaded(requestedScene))&&
        (airborne||following.pending===null&&(!eligible||follower?.covers(focus)));
      if(!installingScene&&!pendingFollowingData&&(interiorReady||exteriorReady)){
        // Register the new ground before the controller probes on its first step after the hold.
        refreshInstalledSceneQueries();
        settleGroundAfterStream();
        const ride=playerRide();
        if(ride?.settleSpawnGround?.()){
         const at=ride.car.body.translation();sim.player.position={...at};sim.player.previous={...at};
        }
        terrainHold(false);return;
      }
      // Following that stopped for good releases the hold; failFollowing has opened the menu with the reason.
      if(following?.enabled===false)terrainHold(false);
    }
    if(pendingFollowingData&&eligible&&!installingScene&&(pendingFollowingData.retryAt===undefined||performance.now()>=pendingFollowingData.retryAt)){const data=pendingFollowingData;pendingFollowingData=undefined;void replaceWalkTerrain(data);return;}
    // A window that failed at the safety boundary is asked for again from the pause, once its backoff passes.
    if(paused||installingScene)return;
    if(!terrainPause)settleGroundAfterStream();
    // Directional lookahead for the next window: vehicles report Rapier
    // velocity, on-foot motion uses heading and blend speed. A passenger seat counts too: riding in the back of
    // INTRO's police car (a recording at 11 m/s) with no lookahead ran the car off the streamed window, and the game
    // held for terrain again and again with the world half drawn.
    const motion=(fleet?.remoteVehicle?(isScriptCar(fleet.remoteVehicle)?fleet.remoteVehicle.car.body:fleet.remoteVehicle.body).linvel():undefined)??fleet?.occupiedPlane?.body.linvel()??(worldCar?.occupied?worldCar.car.body.linvel():undefined)??fleet?.occupiedBoat?.body.linvel()??fleet?.occupiedBike?.body.linvel()??(playerPassenger&&!playerPassenger.car.disposed?playerPassenger.car.car.body.linvel():undefined);
    const followVelocity=motion?{x:motion.x,z:motion.z}:{x:Math.sin(sim.player.heading)*sim.player.speed,z:Math.cos(sim.player.heading)*sim.player.speed};
    const request=follower?.request(focus,eligible,focused&&!fleet?.remoteVehicle?{x:0,z:0}:followVelocity);
    if(!request)return;
    followRequest={id:request.id,sentAt:performance.now(),
      scriptView:staticWorld?.scriptView,
      replyTimeout:setTimeout(()=>failFollowing(request.id,'The terrain request timed out.'),staticWorld?45000:30000)};
    // Resident: the installed window's models plus the pool's retired sources, whose models the main thread still holds.
    if(staticWorld){
      const datasetIdentity=importedScene?.datasetIdentity;
      const resident=datasetIdentity===undefined?undefined:{datasetIdentity,keys:[...new Set([...residentModels.keys(),...(importedScene?.retiredModels().keys()??[])])]};
      staticWorld.request(request.id,request.region,resident);
    }else sceneChannel!.postMessage({type:'region-request',...request});
    // A window asked for a player already outside the installed one (a script teleport) holds at once, before the
    // step can run him over ground that is not there.
    if(eligible&&!airborne&&follower?.needsPause(focus))terrainHold(true);
  }
  /** A window may be asked for and installed under a player who stands, flies, or falls: a parachutist or a jumper
   * over ground that is not streamed in yet would otherwise fall out of the world while the window waited for him
   * to land on nothing (the boundary hold freezes him mid-air). Only a brief hop keeps the swap off. */
  let airborneSince=0;
  /** Set by a script teleport until the player stands again: the window for the new place is asked for at once and
   * the hold freezes him where the script put him, as CStreaming loads the collision under a teleported player before
   * he falls (m_bIsStaticWaitingForCollision). Waiting out the jump allowance let him drop through the unloaded ground
   * first and land below it once the window came in. */
  let scriptTeleported=false;
  /** Deferred ground lookup for a script teleport at this point and its offset from the resulting floor. */
  let groundAfterStream:DeferredScriptGround|undefined;
  function requestScriptTeleportTerrain(groundPending?:DeferredScriptGround){
    fleet?.generateEvenIfClose();
    groundAfterStream=groundPending;
    scriptTeleported=true;scriptSceneDirty=true;
    // Scripts run after scriptSceneTransfer. Hold the next physics step in
    // either direction so the old area cannot consume pendingPedPlacement.
    const installed=importedScene?.area,wanted=mission?.runtime.game.currentArea;
    if(installed!==undefined&&wanted!==undefined&&installed!==wanted)scriptAreaHold=true;
    else requestFollowingTerrain(true);
  }
  const seatedScriptVehicle=()=>{
   const vehicle=worldCar?.occupied?worldCar:fleet?.occupied??playerPassenger?.car??fleet?.occupiedBike??fleet?.occupiedBoat??fleet?.occupiedPlane;
   if(!vehicle)return;
   return {body:isScriptCar(vehicle)?vehicle.car.body:vehicle.body,lift:scriptVehicleBaseOffset(vehicle)};
  };
  const settleGroundAfterStream=()=>{
   const at=groundAfterStream;if(!at)return;
   const seated=seatedScriptVehicle();
   const p=seated?.body.translation()??sim.player.position;
   if(Math.hypot(p.x-at.x,p.z-at.z)>1.5){groundAfterStream=undefined;return;}
   const y=resolveDeferredScriptGround(sim.world,at);
   if(y===undefined)return;
   groundAfterStream=undefined;
   if(seated){
    const {body,lift}=seated,point={x:p.x,y:y+lift,z:p.z};
    body.setTranslation(point,true);if(body.isKinematic())body.setNextKinematicTranslation(point);
    body.setLinvel({x:0,y:0,z:0},true);
    sim.player.position={...point};sim.player.previous={...point};return;
   }
   sim.placePlayerFeet(p.x,y,p.z);sim.player.verticalSpeed=0;
  };
  const playerMayTakeTerrain=()=>{
    const now=performance.now();
    if(scriptTeleported&&follower?.covers(terrainFocus())===false)return true;
    if(sim.player.grounded||!!playerAircraft()){airborneSince=0;scriptTeleported=false;return true;}
    if(scriptTeleported)return true;
    if(!airborneSince)airborneSince=now;
    // A jump is over in well under a second; anything longer is a fall, a parachute descent or a launch.
    return now-airborneSince>700||sim.player.verticalSpeed<-4;
  };
  const replaceWalkTerrain = async (data: TerrainUpdate) => {
    const automatic=data.followId!==undefined;
    if(automatic&&!follower?.matches(data.followId!)){data.prebuilt?.dispose();return;}
    if(automatic&&(!tripSkipTerrain&&!playerMayTakeTerrain()||sim.deathRemaining>0)){pendingFollowingData=data;return;}
    if(!automatic&&follower?.snapshot().pending){sceneChannel?.postMessage({type:'region-error',message:'Wait for the following terrain request.'});return;}
    if(automatic&&installingScene){pendingFollowingData=data;return;}
    let completed=false,replacementStarted=false;
    if(!importedScene||installingScene){
      data.prebuilt?.dispose();
      if(automatic)failFollowing(data.followId!,'The current terrain is unavailable.');
      else sceneChannel?.postMessage({type:'region-error',message:'Wait for the current scene request to finish.'});
      return;
    }
    const quiet=data.keepPlayer===true||automatic&&(!!tripSkipTerrain||remoteMode());
    // A window the follower streams in as the player moves stays off the menu, as CStreaming's loads do: pausing
    // while one installs neither disables the menu nor turns "Resume game" into the workshop's "Walk imported scene".
    const menuQuiet=quiet||automatic;
    installingScene=true;if(!automatic&&!quiet)pause();if(!menuQuiet){menuBusy(true);hud.menuMessage('Preparing the selected terrain…');}
    let installTimeout:ReturnType<typeof setTimeout>|undefined;
    try {
      const dependencies=Promise.all([import('./simulation/nativeSceneDestination'),import('./world/nativeTimecycleBoxes'),
        readSceneVegetationOnce('environment' in data?data.environment:undefined)]);
      const [{nativeSceneDestination,assertInstalledSceneSupport,assertInstalledPedClearance,assertInstalledVehicleClearance,assertInstalledBoatClearance},{prepareTimecycleBoxes},vegetation]=await Promise.race([
        dependencies,new Promise<never>((_,reject)=>{
          installTimeout=setTimeout(()=>reject(new Error('Terrain installation timed out.')),TERRAIN_INSTALL_TIMEOUT_MS);
        }),
      ]);
      if(vegetation&&'proceduralAssets' in data)vegetation.proceduralAssets=data.proceduralAssets as SceneVegetation['proceduralAssets'];
      if(!alive||automatic&&!follower?.matches(data.followId!))return;
      if(automatic&&(!tripSkipTerrain&&!playerMayTakeTerrain()||sim.deathRemaining>0)){pendingFollowingData=data;return;}
      const modifiers=data.timecycleBoxes??[];prepareTimecycleBoxes(modifiers);
      const preserve=data.preservePosition===true;
      if(preserve&&!quiet&&(!playerMayTakeTerrain()||sim.deathRemaining>0))throw new Error('Keep position requires a standing, flying or falling player.');
      let spawn:ReturnType<typeof nativeSceneDestination>|undefined;
      // Swap accounting for the dev state: what the window carried and how long the synchronous replacement took.
      const swapStart=performance.now();
      prepareWindow(data);
      const aircraft=playerAircraft(),boat=fleet?.occupiedBoat;
      const passenger=playerPassenger?.car;
      const car=worldCar?.occupied?worldCar:fleet?.occupied??(isScriptCar(passenger)?passenger:undefined);
      const bike=fleet?.occupiedBike??(isScriptBike(passenger)?passenger:undefined);
      const exteriorFollow=automatic&&importedScene.area===0;
      // The cast and player can be on separate streets. A remote camera
      // window cannot validate or replace the held player's return position.
      const remoteScene=exteriorFollow&&sim.playerHeld&&!!cutsceneFocus&&!follower!.pendingCovers(sim.player.position);
      const at=groundAfterStream,p=sim.player.position;
      // A pending ground lookup still has the native fallback height. Install collision before testing it.
      const settling=exteriorFollow&&(at!==undefined&&Math.hypot(p.x-at.x,p.z-at.z)<=1.5||terrainPause&&!!playerRide()?.settleSpawnGround);
      // A scripted destination loads collision at the authored pose, then the ped or vehicle settles in physics.
      const scriptArrival=exteriorFollow&&terrainPause&&scriptTeleported;
      const checkPedClearance=exteriorFollow&&(scriptArrival||!sim.player.grounded);
      // During exterior streaming the controller can keep shallow floor contact, and deep water can support a swimmer.
      const retainedSupport=exteriorFollow&&sim.player.health>0&&!remoteMode()&&!car&&!bike&&!boat&&!aircraft&&!playerPassenger
       ?{allowRestingGroundContact:true,previousSources:importedScene.sources,
         allowRaisedFloor:!checkPedClearance&&!sim.player.swimming&&!sim.climbing&&!sim.knockdown&&sim.playerCollider.isEnabled(),
         waterLevel:render.lighting.water.levels?.level(p.x,-p.z,p.y),swimming:sim.player.swimming}:undefined;
      let raisedFloor:number|undefined;
      const retainedPosition=(handles:Iterable<number>,committing=false)=>{
        if(aircraft)return {...sim.player.position};
        if(car){
          if(!scriptArrival)return car.car.assertTerrainSupport(handles);
          const {boundsMin:min,boundsMax:max}=car.nativeBody;
          assertInstalledVehicleClearance(sim.world,handles,car.car.body,{min:[min.x,min.y,min.z],max:[max.x,max.y,max.z]});
          return {...p};
        }
        if(bike){
          if(!scriptArrival)return bike.assertTerrainSupport(handles);
          assertInstalledVehicleClearance(sim.world,handles,bike.body,bike.assets.collision.bounds);
          return {...p};
        }
        if(exteriorFollow&&boat){
          // A newly loaded boat can reach this check before its very first buoyancy step.
          assertInstalledBoatClearance(sim.world,handles,boat.body,boat.assets.collision!.bounds);
          return {...p};
        }
        if(checkPedClearance)return assertInstalledPedClearance(sim.world,handles,sim.playerBody.translation(),sim.player.crouched,sim.pendingPedPlacement);
        const center=sim.playerBody.translation();
        const foot=assertInstalledSceneSupport(sim.world,handles,center,sim.player.crouched,retainedSupport);
        if(committing&&retainedSupport?.allowRaisedFloor&&foot.y+sim.playerCenterHeight>center.y+.001)raisedFloor=foot.y;
        return foot;
      };
      // Only retry while physics can change the pose. A held frame would repeat the same query on the same candidate.
      const retrySupport=automatic&&!paused&&!terrainPause&&(data.supportRetries??0)<SUPPORT_RETRY_LIMIT;
      // A pre-built window lets the support check run against the colliders the next window will own before
      // anything is assembled; a miss then keeps the pre-built window for the retry instead of rebuilding it.
      if(data.prebuilt&&retrySupport&&preserve&&!quiet&&!remoteScene&&!settling&&!aircraft){
        const handles=importedScene.previewHandles(data.prebuilt);
        try{if(handles)retainedPosition(handles);}
        catch(error){throw new SupportRetry(error instanceof Error?error.message:String(error));}
      }
      const {payloadBytes,resident:residentCount}=data.transfer!;
      replacementStarted=true;
      const next=importedScene.replace(data.parts,candidate=>{
        if(remoteScene)return;
        if(quiet||settling){spawn={...sim.player.position};return;}
        if(!preserve){spawn=nativeSceneDestination(data.parts,data.preferredSpawn);return;}
        try{spawn=retainedPosition(candidate.sources.keys(),true);}
        catch(error){
          if(!automatic)throw error;
          // The check is advisory: CStreaming never refuses a sector. A miss while the game runs (an airborne car,
          // a brushed wall) retries briefly; then the window installs where the player stands and physics settles it.
          const message=error instanceof Error?error.message:String(error);
          if(retrySupport)throw new SupportRetry(message);
          supportOverrides++;lastSupportMiss=message;console.warn(`Terrain window installed without support confirmation: ${message}`);
          spawn={...sim.player.position};
        }
      },data.datasetIdentity,vegetation,data.prebuilt,data.emptyExterior);
      if(!automatic){stopFollowingTerrain();}
      importedScene=next;installedScriptView=data.scriptView;
      if(raisedFloor!==undefined)sim.alignToStreamedFloor(raisedFloor);
      if(next.datasetIdentity===buildingSwapDataset)buildingSwaps.windowInstalled(data.parts);
      redrawHeld();reapplySmashedProps(next);prunePropStates(next);restoreMapFireDamage(next);localLighting.setModifiers(modifiers);render.lighting.area=next.area;
      lastSwap={ms:+(performance.now()-swapStart).toFixed(1),latencyMs:data.latencyMs??0,workerMs:+(data.workerMs??0).toFixed(0),timings:data.timings??{},parts:data.parts.length,placements:next.instanceCount,reusedPlacements:next.reusedPlacementCount,pooledModels:next.pooledModelCount,payloadMB:+(payloadBytes/1e6).toFixed(1),resident:residentCount,prebuiltMs:data.prebuiltMs??0,stages:Object.fromEntries(Object.entries(next.buildStages).map(([k,v])=>[k,+v.toFixed(1)]))};
      residentModels=residentModelsOf(data.parts);
      if(spawn)sim.respawn=spawn;
      if(!preserve&&!quiet){sim.resetPlayer();render.yaw=sim.player.heading+Math.PI;}if(!automatic&&!quiet)sound.reset(sim);
      if(!menuQuiet){hud.button('play').hidden=false;hud.button('play').textContent='Walk imported scene';
      hud.menuMessage('Terrain updated. Current environment and character settings are retained.');}
      if(automatic)follower!.finish(data.followId!,true);completed=true;
      sceneChannel?.postMessage({type:'region-installed'});
      return true;
    } catch(error) {
      if(!alive||automatic&&!follower?.matches(data.followId!))return;
      if(error instanceof SupportRetry&&automatic){data.supportRetries=(data.supportRetries??0)+1;data.retryAt=performance.now()+SUPPORT_RETRY_MS;pendingFollowingData=data;return;}
      const message=error instanceof Error?error.message:'Terrain replacement failed.';
      if(automatic)failFollowing(data.followId!,message);
      else hud.menuMessage(`${message} The previous terrain is still available.`);
      sceneChannel?.postMessage({type:'region-error',message});
    } finally {
      clearTimeout(installTimeout);
      // A deferred request still owns its preparation until replacement starts consuming it.
      if(replacementStarted||pendingFollowingData!==data){data.prebuilt?.dispose();data.prebuilt=undefined;}
      installingScene=false;
      if(automatic&&(completed||!follower?.matches(data.followId!)))discardFollowWindow(data.followId!);
      if(alive&&!menuQuiet)menuBusy(false);
    }
  };
  /** CEntryExit::TransitionFinished once the screen is black: CStreaming::LoadScene at the spawn point's exit in its
   * area (the game clock is suspended meanwhile), then the teleport. */
  /** Restore checkpoint armour and clock, and place the player once the saved terrain is ready. */
  function restoreSavedLocation(saved:NonNullable<typeof progression.savedLocation>,place:boolean,restoreCalendar=false){
    if(place)playerAreaCode=saved.area??0;
    sim.timeMinutes=saved.timeMinutes;if(saved.weekDay)sim.weekDay=saved.weekDay;
    mission?.runtime.game.clock.resume(sim.timeMinutes,sim.weekDay,restoreCalendar?saved.calendar:undefined);
    if(saved.armour!==undefined)sim.player.armour=saved.armour;
    if(!place)return;
    // Interior disc respawns can be slightly below the floor. Use nearby support only,
    // after collision has loaded, so a ray cannot select a different storey.
    const floor=saved.area?markerGround(saved.x,saved.y,saved.z+.65):undefined;
    const height=floor!==undefined&&Math.abs(floor-saved.z)<=.65?floor:saved.z;
    const position={x:saved.x,y:height,z:-saved.y};
    sim.flushPlayerTasks();sim.player.position={...position};sim.player.previous={...position};sim.player.heading=saved.heading;
    sim.playerBody.setTranslation({x:position.x,y:position.y+.9,z:position.z},true);sim.playerBody.setNextKinematicTranslation({x:position.x,y:position.y+.9,z:position.z});
    render.yaw=saved.heading+Math.PI;
  }
  /** MAIN initializes again on browser reload. Apply the saved weather and blend at the checkpoint handoff. */
  function restoreCheckpointEnvironment(saved:NonNullable<typeof progression.savedLocation>){
    if(saved.weather){
      weather.restoreCheckpoint(saved.weather,saved,gameTimeMs);weatherStarted=true;
      localLighting.setWeatherState(weather.state());render.lighting.water.wavyness=weather.wavyness;
      const game=mission?.runtime.game;
      if(game){game.oldWeather=saved.weather.old;game.newWeather=saved.weather.new;game.forcedWeather=saved.weather.forced;}
    }
    if(saved.extraColour)localLighting.restoreExtraColour(saved.extraColour);
  }
  function failCheckpointWindow(){
    if(!checkpoint)return;
    checkpointBuildings=undefined;
    checkpoint.terrain=false;
    const p=sim.player.position;
    follower=createTerrainFollower({x:p.x,y:-p.z,radius:180,lodRadius:1000,includeCollisionBounds:true});
    follower.primeNext=true;
  }
  /** Deadline for an individual terrain transfer request. */
  const TRANSFER_TIMEOUT_MS=45000;
  const requestedCollision=new RequestedSceneCollision(sim.world,{
    request:(point,scriptIpls)=>{
      const {requestId}=allocateTerrainTransfer();staticWorld?.requestCollision(requestId,point,scriptIpls);return requestId;
    },cancel:id=>staticWorld?.forgetTransfer(id),timeoutMs:TRANSFER_TIMEOUT_MS,
  },()=>sim.refreshCollisionQueries());
  function streamMissionCollision(m:import('./simulation/ScmMission').ScmMission){
    const points:CollisionRequestPoint[]=[];
    const area=importedScene?.area;
    if(staticWorld&&area!==undefined&&area===m.runtime.game.currentArea&&!m.stopped){
      // Exclude only normal terrain. Supplemental ground must survive until physics settles the placement.
      const include=({x,z}:{x:number;z:number})=>{
        if(!sceneCoversCollision(x,z))points.push({x,y:-z,area});
      };
      for(const entity of m.waitingMissionVehicles()){
        const vehicle=entity as ScriptCar & VehicleVisibility;
        if(!vehicle.frozen&&inArea(vehicle.areaCode??0,area))include(vehicle.car.body.translation());
      }
      for(const entity of m.waitingMissionPeds()){
        const ped=onFoot(entity);
        if(!ped||ped.frozen||ped.flags?.loadsCollision===false||ped.collisionWait?.outsideScene||!inArea(ped.areaCode??0,area))continue;
        include(ped.actor.player.position);
        const ground=ped.collisionWait?.groundPending;
        if(ground&&ground.height===undefined)include(ground);
      }
    }
    requestedCollision.setMissionWaits(points);
  }
  function requestScriptCollision(x:number,y:number,area:number){
    if(!staticWorld||!importedScene)return;
    if(area===0&&importedScene.area===0&&follower?.coversArea({x,z:-y},REQUEST_COLLISION_REACH*Math.SQRT2))return;
    requestedCollision.setScriptIpls(scriptIplNames(mission?.runtime.game.iplGroups));
    requestedCollision.request({x,y,area});
  }
  let checkpointBuildings:ReturnType<typeof preloadCheckpointBuildings>|undefined;
  function preloadCheckpointBuildings(saved:NonNullable<typeof progression.savedBuildingSwaps>){
    const models=new Map<string,import('./assets/scene').ScenePart>();
    const deadline=performance.now()+TRANSFER_TIMEOUT_MS;
    const ready=Promise.all([...new Set(saved.rows.map(row=>row[3]))].map(async name=>{
      // The ready handler constructs ScriptObjectViews in the same turn, before these reads begin.
      await Promise.resolve();
      try{const part=await scriptObjectViews?.sceneModelPart(name);if(part)models.set(name,part);}
      catch(error){console.warn(`Checkpoint building model ${name}: ${String(error)}`);}
    }));
    return {saved,models,ready,deadline};
  }
  async function restoreCheckpointBuildings(datasetIdentity:string|undefined){
    const pending=checkpointBuildings;
    if(!pending)return;
    try{
      if(pending.saved.datasetIdentity!==datasetIdentity)return;
      let timeout:ReturnType<typeof setTimeout>|undefined;
      await Promise.race([pending.ready,new Promise<void>(resolve=>{
        timeout=setTimeout(resolve,Math.max(0,pending.deadline-performance.now()));
      })]).finally(()=>clearTimeout(timeout));
      if(!alive||checkpointBuildings!==pending)return;
      const placements=permanentObjectPlacements,views=scriptObjectViews;
      if(placements?.datasetIdentity!==datasetIdentity||!views)return;
      // The worker sends its text IPL index before producing the first collision-bounded window.
      const swaps=new NativeBuildingSwaps();
      swaps.restore(pending.saved.rows,(source,row,original,current)=>{
        const previous=views.modelId(original),replacement=pending.models.get(current);
        if(!replacement||previous===undefined||!placements.restoreBuilding(source,row,previous,replacement))return;
        return replacement;
      });
      buildingSwaps=swaps;buildingSwapDataset=datasetIdentity;
      const missing=pending.saved.rows.length-swaps.snapshot().tracked.length;
      if(missing)console.warn(`Could not restore ${missing} checkpoint building replacement(s).`);
    }finally{if(checkpointBuildings===pending)checkpointBuildings=undefined;}
  }
  // The worker queues negative IDs independently of the replaceable exterior follow windows.
  let nextTerrainTransferId=-1;
  const allocateTerrainTransfer=():TerrainTransferRequest=>({requestId:nextTerrainTransferId--});
  function releaseTerrainTransfer(transfer?:TerrainTransferRequest){
    if(!transfer)return;
    clearTimeout(transfer.timer);
    staticWorld?.forgetTransfer(transfer.requestId);
  }
  function transferRegion({x,y,area}:{x:number;y:number;area?:number}):SceneRegion{
    return area?{x,y,radius:100,includeCollisionBounds:true,interior:area}:{x,y,radius:180,lodRadius:1000,includeCollisionBounds:true};
  }
  const emptyScriptTerrain=():TerrainUpdate=>({parts:[],datasetIdentity:importedScene?.datasetIdentity,emptyExterior:true});
  function finishSavedTerrain(target:SavedTerrainTransfer,terrain:TerrainUpdate,centre:{x:number;y:number}=target){
    const checkpointReply=target.kind==='checkpoint';
    const liveTarget=target.kind==='script'||target.kind==='restart'?target:undefined;
    if(!liveTarget)savedTransfer=undefined;
    releaseTerrainTransfer(target);
    // A game already under way takes the window as a door's is taken, behind the frozen step: the menu
    // opened over it and stayed up, so a save loaded indoors or a death indoors left the game paused.
    const running=started&&!paused;
    // The step stays held until the window is in: run over the old one meanwhile, a player the script had put
    // in an interior fell through the street's empty sky beneath it.
    savedTransferInstalling=true;
    void (async()=>{
      const installed=await (async()=>{
        if(checkpointReply)await restoreCheckpointBuildings(terrain.datasetIdentity);
        return replaceWalkTerrain({...terrain,followId:undefined,preservePosition:false,preferredSpawn:{x:target.x,z:-target.y},...(running||target.script||checkpointReply?{keepPlayer:true}:{})});
      })().catch(()=>false).finally(()=>{savedTransferInstalling=false;});
      if(!alive)return;
      if(!installed){
       if(checkpointReply)failCheckpointWindow();
       else if(target.kind==='cutscene')failCutsceneWindow(target,'The cutscene terrain could not be installed.');
       else if(liveTarget)failLiveTerrain(liveTarget,'The destination terrain could not be installed.');
       else if(!target.quiet)hud.message('Your save point could not be loaded.');
       return;
      }
      // Scripted area changes bypass both the door and exterior follower
      // handoffs. Publish the new colliders before the first placement sweep.
      if(target.kind==='script')refreshInstalledSceneQueries();
      if(liveTarget)savedTransfer=undefined;
      if(!target.script){
        const position={x:target.x,y:target.z,z:-target.y};
        sim.flushPlayerTasks();sim.player.position={...position};sim.player.previous={...position};sim.player.heading=target.heading;
        sim.playerBody.setTranslation({x:position.x,y:position.y+.9,z:position.z},true);sim.playerBody.setNextKinematicTranslation({x:position.x,y:position.y+.9,z:position.z});
        render.yaw=target.heading+Math.PI;if(running)sim.respawn={...position};
      }
      // CGame::currArea is the window's: a save's own (SimpleVariablesSaveStructure), 0 after a restart; a
      // script's stays what it set.
      if(!target.script){playerAreaCode=target.area??0;if(mission)mission.runtime.game.currentArea=playerAreaCode;}
      interiorCentre=target.area?{x:centre.x,y:centre.y,z:target.z}:undefined;
      // Inside, nothing follows (as after a door) and the way back out is the doors the save kept; a script's
      // teleport leaves the door stack as it was.
      if(target.area){follower=undefined;pedestrians?.removeAllRandomPeds();if(entryExits&&!target.script){
        const door=entryExits.restoreStack(target.enexStack??[],target.enexLinks);if(door){
          // Older checkpoints take their lighting from the door that loaded the interior.
          if(!checkpointReply||!checkpoint?.location.extraColour)spawnPointSky(door);
        }}}
      else follower=createTerrainFollower(transferRegion(centre));
      if(checkpointReply&&checkpoint)checkpoint.terrain=true;
      else if(!target.quiet)hud.message('Loaded your last save point.');
    })();
  }
  function requestLiveTerrain(target:Omit<LiveTerrainTransfer,keyof TerrainTransferRequest>){
    if(!staticWorld)return;
    const transfer:LiveTerrainTransfer={...target,...allocateTerrainTransfer()};
    savedTransfer=transfer;
    const prepared=transfer.kind==='script'?takePreparedScriptScene(transfer,transfer.allowEmptyExterior):undefined;
    if(prepared){finishSavedTerrain(transfer,prepared.terrain,prepared.centre);return;}
    transfer.timer=setTimeout(()=>{
      if(savedTransfer===transfer)failLiveTerrain(transfer,'The destination terrain did not load in time.');
    },TRANSFER_TIMEOUT_MS);
    staticWorld.request(transfer.requestId,transferRegion(transfer),undefined,transfer.allowEmptyExterior);
  }
  function failLiveTerrain(transfer:LiveTerrainTransfer,message:string){
    releaseTerrainTransfer(transfer);
    // The player already stands at the requested coordinates. Keep the hold through backoff and manual retry.
    if(++transfer.failures>=REGION_FAILURE_LIMIT){
      pause();menuBusy(false);
      hud.menuMessage(`${message} Resume to retry the destination.`);
      return;
    }
    transfer.timer=setTimeout(()=>{
      if(savedTransfer===transfer)requestLiveTerrain(transfer);
    },REGION_RETRY_MS[transfer.failures-1]);
  }
  function startInteriorTransfer(t:EntryExitTransition){
    if(!staticWorld){entryExits?.cancel();mission?.runtime.game.pads.setDisabled(0,'enterCar',false);return;}
    const transfer:NonNullable<typeof interiorTransfer>={...allocateTerrainTransfer(),transition:t};
    interiorTransfer=transfer;entryExitGeneration++;
    // The entrance starts inside a physics step. Discard the remaining steps for this frame.
    clock.reset();stopFollowingTerrain();
    // A request the worker never answers gives up after the time an ordinary terrain request has.
    transfer.timer=setTimeout(()=>{if(interiorTransfer===transfer)failInteriorTransfer('The entrance could not be loaded in time.');},TRANSFER_TIMEOUT_MS);
    const [x,y]=t.spawn.exit,area=t.spawn.area;
    staticWorld.request(transfer.requestId,area===0?{x,y,radius:180,lodRadius:1000,includeCollisionBounds:true}:{x,y,radius:100,includeCollisionBounds:true,interior:area});
  }
  async function finishInteriorTransfer(data:TerrainUpdate){
    const transfer=interiorTransfer!;
    releaseTerrainTransfer(transfer);
    const t=transfer.transition,spawn=t.spawn;
    const installed=await replaceWalkTerrain({...data,followId:undefined,preservePosition:false,keepPlayer:true}).catch(()=>false);
    if(!alive)return;
    if(!installed){failInteriorTransfer('The entrance could not be loaded.');return;}
    refreshInstalledSceneQueries();
    // CEntryExit::FindValidTeleportPoint against the world (TestSphereAgainstWorld 0.35, GetIsLineOfSightClear).
    const toBrowser=(p:[number,number,number])=>({x:p[0],y:p[2],z:-p[1]});
    const point=findValidTeleportPoint(spawn.exit,p=>!!sim.world.intersectionWithShape(toBrowser(p),{x:0,y:0,z:0,w:1},new RAPIER.Ball(.35),undefined,undefined,sim.playerCollider),(a,b)=>{
      const from=toBrowser(a),to=toBrowser(b),d={x:to.x-from.x,y:to.y-from.y,z:to.z-from.z},length=Math.hypot(d.x,d.y,d.z)||1;
      return !sim.world.castRay(new RAPIER.Ray(from,{x:d.x/length,y:d.y/length,z:d.z/length}),length,true,undefined,undefined,sim.playerCollider);
    });
    // CPed::Teleport to the ped centre, then the spawn point's exit heading (native forward (−sin, cos)).
    const feet={x:point[0],y:point[2]-1,z:-point[1]},heading=spawn.exitAngle*Math.PI/180+Math.PI;
    sim.flushPlayerTasks();sim.player.position={...feet};sim.player.previous={...feet};sim.player.heading=heading;sim.player.speed=0;sim.respawn={...feet};
    sim.playerBody.setTranslation({x:feet.x,y:feet.y+.9,z:feet.z},true);sim.playerBody.setNextKinematicTranslation({x:feet.x,y:feet.y+.9,z:feet.z});
    // CEntryExit::TransitionFinished hands camera ownership back at the destination.
    // A fixed shot in the previous area would otherwise be installed again every frame.
    mission?.restorePlayerCamera();
    if(scriptFixedCamera&&render.fixedCamera===scriptFixedCamera)render.fixedCamera=undefined;
    scriptFixedCamera=undefined;
    render.arriveAtDoor(heading);
    // CPopulation::RemoveAllRandomPeds before the new area's ambient fill.
    pedestrians?.removeAllRandomPeds();
    pedestrians?.applyEntryExitPedRoster(t.enex.name,spawn.area);
    // CEntryExit::GenerateAmbientPeds on an exit to the outside world: CPopulation::CreateWaitingCoppers.
    if(spawn.area===0&&law.level>0)void createWaitingCoppers({x:point[0],y:point[1],z:point[2]},spawn.exitAngle*Math.PI/180)
     .catch(error=>{if(alive)console.warn('Waiting cops could not spawn',error);});
    if(spawn.area!==0){
      const generation=entryExitGeneration,count=(t.enex.link??t.enex).pedCount;
      void pedestrians?.populateInterior(feet,spawn.area,count,/^POLICE[1-4]$/i.test(t.enex.name),
       ()=>alive&&entryExitGeneration===generation&&render.lighting.area===spawn.area)
       .catch(error=>{if(alive)console.warn('Interior pedestrians could not spawn',error);});
    }
    // TransitionFinished: a spawn point that accepts the player's group warps his followers in with him
    // (IsTeleportPointValid: a clear 0.35 sphere in sight of him).
    if(spawn.flags&ENEX.ACCEPT_NPC_GROUP){
      const eye={x:feet.x,y:feet.y+1,z:feet.z};
      pedestrians?.warpGangWithPlayer(feet,spawn.area,q=>{
        const c={x:q.x,y:q.y+1,z:q.z};if(sim.world.intersectionWithShape(c,{x:0,y:0,z:0,w:1},new RAPIER.Ball(.35),undefined,undefined,sim.playerCollider))return false;
        const d={x:c.x-eye.x,y:c.y-eye.y,z:c.z-eye.z},length=Math.hypot(d.x,d.y,d.z)||1;
        return !sim.world.castRay(new RAPIER.Ray(eye,{x:d.x/length,y:d.y/length,z:d.z/length}),length,true,RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,sim.playerCollider);
      },ped=>{
        const handle=mission?.peds.handleOf(ped);
        if(handle!==undefined)mission?.peds.setEntryExit(handle,spawn.area?t.enex:undefined,spawn.area);
      });
    }
    playerAreaCode=spawn.area;
    entryExits?.arrived();mission?.runtime.game.pads.setDisabled(0,'enterCar',false);rebuildPlayerIfNeeded();
    // TransitionFinished (EntryExit.cpp:350, 376): CGame::currArea = ms_spawnPoint->m_nArea, which GET_AREA_VISIBLE reads.
    // Only SET_AREA_VISIBLE wrote it before, so a script asking which area CJ walked into heard 0 (INTRO2 never asked
    // for the SHOP animations in the barber's and waited for them for ever after the haircut).
    if(mission){
      mission.runtime.game.currentArea=spawn.area;
      mission.finishInteriorLootTransfer(spawn.area,t.enex.rect);
    }
    spawnPointSky(spawn);
    // TransitionFinished's shop (reconstructed): a reward interior's door unloads the shop, any other door loads the
    // shop its name names and marks its pair as the reward side.
    {const shopping=mission?.runtime.game.shopping,door=t.enex;
     if(shopping){if(door.flags&ENEX.REWARD_INTERIOR)shopping.removeLoadedShop();else{try{shopping.loadShop(door.name);}catch(error){console.warn('LoadShop',door.name,error);}if(door.link)door.link.flags|=ENEX.REWARD_INTERIOR;}}}
    follower=spawn.area===0?createTerrainFollower({x:point[0],y:point[1],radius:180,lodRadius:1000,includeCollisionBounds:true}):undefined;
    interiorCentre=spawn.area===0?undefined:{x:point[0],y:point[1],z:point[2]};
    interiorTransfer=undefined;last=performance.now();
    cameraFade.fade(1000,1,gameTimeMs);
  }
  /** TransitionFinished (EntryExit.cpp:461): the spawn point's sky colour, less one, is its extra timecycle colour, on at
   * once (CTimeCycle::StartExtraColour); a spawn point without one turns the extra colour off. Without it an interior
   * kept the street's sky behind its rooms and the street's ambient on its walls. */
  function spawnPointSky(spawn:{skyColor:number}){
    if(spawn.skyColor>0&&spawn.skyColor<=16)localLighting.startExtraColour(spawn.skyColor-1,false);else localLighting.stopExtraColour(false);
  }
  function failInteriorTransfer(message:string){
    releaseTerrainTransfer(interiorTransfer);interiorTransfer=undefined;last=performance.now();entryExits?.cancel();mission?.runtime.game.pads.setDisabled(0,'enterCar',false);
    follower=importedScene?.area===0?createTerrainFollower({x:sim.player.position.x,y:-sim.player.position.z,radius:180,lodRadius:1000,includeCollisionBounds:true}):undefined;
    cameraFade.fade(1000,1,gameTimeMs);hud.message(message);
  }
  if (importedMode) {
    // The area under the title; the whole of San Andreas would only say the title again.
    {const location=hud.element.querySelector<HTMLElement>('.menu-location')!;location.textContent=walkDemo?WORLD_START.name:'Imported scene';
     location.hidden=location.textContent===hud.element.querySelector('.menu h1')?.textContent;}
    // A local imported scene has no zone file of its own, so its label stands in; the world names its zones every frame.
    if(!walkDemo)hud.names.setZoneName('Imported scene',true);
    hud.button('play').hidden = true;

    let bundledProceduralAssets:Awaited<ReturnType<typeof import('./assets/nativeProcAssets').readNativeProcAssets>>|undefined;
    const installScene = async (data: { parts: import('./assets/scene').ScenePart[]; timecycleBoxes?: import('./assets/timecycleBoxes').TimecycleBox[]; preferredSpawn?: { x: number; z: number } }) => {
      if (importedScene || installingScene) return;
      installingScene = true;
      try {
        const [[{ installNativeScene }, { importedSpawn }], vegetation, population] = await Promise.all([
          sceneInstallers ?? loadSceneInstallers(),
          readSceneVegetationOnce('environment' in data ? data.environment : undefined),
          streetPopulation,
        ]);
        if(vegetation&&bundledProceduralAssets)vegetation.proceduralAssets=bundledProceduralAssets;
        if (!alive) return;
        surfaceAudio=undefined;surfaceSprint=undefined;surfaceClimbable=undefined;surfacePavement=undefined;surfaceSprintBlocked=false;
        const environmentWarnings=await loadSceneEnvironment('environment' in data?data.environment:undefined,{lighting:disposeLighting,water:disposeWater,particle:{load:async file=>{void skids.loadTexture(file).catch(()=>false);
          // CCustomRoadsignMgr::Initialise reads `roadsignfont` from particle.txd.
          try{const [font]=decodeNamedTextures(['roadsignfont'],new Uint8Array(await file.arrayBuffer()));if(font&&!font.compressed)roadsigns.setFont({width:font.mips[0].width,height:font.mips[0].height,data:font.mips[0].data});}catch{}
          return disposeSunTexture.load(file);}},surfaceInfo:{load:async file=>{
          if(file.size>4*1024*1024)return false;
          try{const flags=readSurfaceMovementFlags(await file.text());surfaceSprint=flags.sprint;surfaceClimbable=flags.climbable;surfaceSteep=flags.steepSlope;surfaceSoftLand=flags.softLand;surfacePavement=flags.pavement;return true;}catch{surfaceSprint=surfaceClimbable=surfacePavement=undefined;return false;}
        }},surfaceAudio:{load:async file=>{
          surfaceAudio=undefined;if(file.size>1024*1024)return false;
          try{const parsed=readSurfaceAudio(await file.text());if(parsed.warnings.length)return false;surfaceAudio=parsed;return true;}catch{return false;}
        }}},files=>sound.loadNativeFootsteps(files),async files=>{
          try{if(characterToken)return true;const {readLocalPlayerCharacter}=await (bundledCharacter??import('./assets/localPlayerCharacter'));const source=await readLocalPlayerCharacter(files);if(!alive)return false;render.installCharacter(source);
           playerBody=new PlayerAppearance(files.body,render.nativeCharacter!);rebuildPlayerIfNeeded();return true;}catch{return false;}
        });
        if(!alive)return;
        localLighting.setModifiers(data.timecycleBoxes??[]);
        importedScene = installNativeScene(sim.world, render.scene, data.parts,{datasetIdentity:'datasetIdentity' in data?data.datasetIdentity as string|undefined:undefined,vegetation,roadsigns,occlusion});
        residentModels=residentModelsOf(data.parts);
        smashedPlacements.clear();movedPlacements.clear();
        render.lighting.area=importedScene.area;
        applySceneObjectData();
        importedScene.setTime(sim.timeMinutes,localLighting.sample(sim.timeMinutes)?.ambient);
        sim.world.step();
        sim.respawn = importedSpawn(sim.world, data.parts, new Set(importedScene.sources.keys()), sim.playerCollider, data.preferredSpawn); sim.resetPlayer();
        render.yaw = sim.player.heading + Math.PI; sound.reset(sim);
        // The title may have used up its redraws while the first terrain
        // package was downloading. Show the installed street immediately.
        redrawHeld();
        const playButton=hud.button('play');
        playButton.hidden=false;
        playButton.textContent=campaign?'Start Game':walkDemo?`Explore ${WORLD_START.name}`:'Walk imported scene';
        if(campaign){
          updatePlayButton();
          if(title){
            title.ready();
            updateCampaignSlots();
            hud.button('title-resume').onclick=()=>{
              const slots=progression.checkpointSlots()?.filter(slot=>slot.occupied);
              if(slots?.length===1)loadCampaignSlot(slots[0].number);
              else{
                showCampaignActions(true,false);
                openCampaignDialog('load');
              }
            };
          }
          playButton.setAttribute('aria-controls','campaign-actions');
          playButton.setAttribute('aria-expanded','false');
          playButton.onclick=()=>showCampaignActions(campaignActions.hasAttribute('hidden'));
          hud.button('campaign-new').onclick=()=>openCampaignDialog('new');
          campaignLoad.onclick=()=>openCampaignDialog('load');
          campaignDelete.onclick=()=>openCampaignDialog('delete');
          hud.button('campaign-back').onclick=()=>showCampaignActions(false);
        }
        const environmentNotice=import.meta.env.DEV&&environmentWarnings.length?`Environment files unavailable: ${environmentWarnings.join(', ')}.`:'';
        const root=document.documentElement as HTMLElement & {webkitRequestFullscreen?:()=>void};
        const homeScreenTip=touch&&walkDemo&&!installedAtLaunch&&/iPhone|iPod/.test(navigator.userAgent)&&
          !root.requestFullscreen&&!root.webkitRequestFullscreen?'Use Share → Add to Home Screen to play full screen.':'';
        if(characterToken){characterTestWarnings=environmentNotice?` ${environmentNotice}`:'';refreshCharacterTestMenu();}
        else hud.menuMessage([environmentNotice,homeScreenTip].filter(Boolean).join(' '));
        if('followRegion' in data&&data.followRegion)follower=createTerrainFollower(data.followRegion as SceneRegion);
        if(population){
          pedestrians=new population.WorldPedestrians(sim,render.scene,new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href,()=>render.nativeCharacter,law);
            if(party.isJoined)pedestrians.setNetworkAuthority(party.isHost);
          pedestrians.onNetworkDamage=hit=>party.sendNpcHit(hit);
          if(pendingCheatRoster){
            void pedestrians.applyPopulationTheme(pendingCheatRoster);
            pendingCheatRoster=undefined;
          }
          pedestrians.riotsHere=riotsHere;
          pedestrians.scriptGroupFollowers=ped=>{
           const handle=ped==='player'?1:mission?.peds.handleOf(ped);
           if(handle===undefined||!mission)return;
           for(const group of mission.groups.values())if(group.isMember(handle))return group.countFollowers();
          };
          pedestrians.onPavement=(foot,collider)=>{
           if(!surfacePavement)return false;
           const hit=sampleNativeGroundHit(sim.world,foot,collider),source=hit&&collisionSourceAt(hit.collider.handle);
           const surface=source&&nativeCollisionSurface(source,hit);
           return !!surface&&surfacePavement.get(surface.material)===true;
          };
          pedestrians.sampleGroundBrightness=(foot,collider,night)=>{
           const hit=sampleNativeGroundHit(sim.world,foot,collider);
           if(!hit)return;
           const source=collisionSourceAt(hit.collider.handle);
           if(!source)return vehicleAtContact(hit.collider)?.contactBrightness(night);
           const surface=nativeCollisionSurface(source,hit);
           return surface&&nativeContactBrightness(surface.light,night);
          };
          pedestrians.gunshotSenseRangeForRiot2=()=>mission?.runtime.game.gunshotSenseRangeForRiot2??-1;
          sim.nearestPedNode=position=>pedestrians?.nearestPedNode(position);
          // Crossing peds read the same traffic-light timer as the cars.
          pedestrians.lightClock=()=>gameTimeMs;
          pedestrians.cityUnlocked=cityUnlocked;
          pedestrians.totalRespect=()=>mission?.runtime.game.stats.get(STAT_TOTAL_RESPECT)??0;
          pedestrians.playerArmed=()=>{const fire=weapons.inventory.info()?.fire;return fire==='instant'||fire==='projectile';};
          pedestrians.playerEvasiveDive=()=>!!playerDive;
          pedestrians.playerHasNonMeleeWeapon=()=>{const fire=weapons.inventory.info()?.fire;return fire!==undefined&&fire!=='melee';};
          pedestrians.canSpawn=(point,radius)=>populationOutsideView(render.camera,point,radius);
          pedestrians.ambientCreationBlocked=()=>cutscenes?.state==='loading'||cutscenes?.state==='loaded';
          pedestrians.gangResidencyBlocked=()=>{
           const aircraft=playerAircraft();
           if(!aircraft)return false;
           if(!aircraft.helicopter)return true;
           const speed=aircraft.body.linvel();
           return Math.hypot(speed.x,speed.z)>5; // 0.1 native units per frame
          };
          const lastPopulationCamera=new Vector3();
          let populationCameraGround=0;
          pedestrians.populationStreamingBlocked=()=>{
           if(mission?.runtime.game.disableStreaming)return true;
           // CCamera::CalculateGroundHeight(ENTITY_BB_BOTTOM) caches the building or dummy beneath the camera.
           const c=render.camera.position;
           if(Math.abs(c.x-lastPopulationCamera.x)>20||Math.abs(c.y-lastPopulationCamera.y)>20||Math.abs(c.z-lastPopulationCamera.z)>20){
            lastPopulationCamera.copy(c);
            const hit=sim.world.castRay(new RAPIER.Ray({x:c.x,y:1000,z:c.z},{x:0,y:-1,z:0}),2000,true,
             RAPIER.QueryFilterFlags.ONLY_FIXED|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,sim.playerCollider,undefined,
             collider=>{const kind=importedScene?.sources.get(collider.handle)?.entityKind;return kind==='building'||kind==='dummy'||kind==='unknown';});
            if(hit){
             const info=importedScene?.placementInfo(hit.collider.handle),bounds=info?.part.collision?.bounds;
             const small=bounds&&bounds.max[0]-bounds.min[0]<=120&&bounds.max[1]-bounds.min[1]<=120;
             populationCameraGround=Math.max(0,small&&info?info.placement.position[2]+bounds.min[2]:1000-hit.timeOfImpact);
            }
           }
           return c.y-populationCameraGround>=50;
          };
          pedestrians.playerCorpseLookBlocked=()=>!!render.firstPerson||weapons.fightStance||weapons.aiming&&weapons.inventory.weapon.kind==='melee';
          pedestrians.onShot=(from,to,weapon,hit,shooter)=>{weapons.npcShot(from,to,weapon,hit);sound.combat('fire',weapon,from,'npc',shooter);};
          pedestrians.prepareBulletImpact=scriptDriveByWorld.prepareBulletImpact;
          pedestrians.onAreaShot=(weapon,from,at,shooter)=>{weapons.pedAreaShot(weapon,from,at,shooter);sound.combat('fire',weapon,from,'npc');};
          pedestrians.onProjectileShot=(weapon,from,direction,ownerBody)=>{if(weapons.pedProjectileShot(weapon,from,direction,ownerBody))sound.combat('fire',weapon,from,'npc');};
          pedestrians.noPoliceZone=()=>cullZones.noPolice;
          pedestrians.onCameraFlash=at=>worldFx.objectFx('camflash',[at.x,-at.z,at.y]);
          pedestrians.onMeleeHit=(position,byPlayer)=>sound.combat('impact',0,position,byPlayer?'player':'npc');
          // CPed::CreateDeadPedWeaponPickups: each gun lands at CreateDeadPedPickupCoors round the body, 0.3 higher.
          pedestrians.onDropWeapon=(position,weapon,rounds,persist)=>{
           const spot=mission?.deadPedPickupCoordsAt({x:position.x,y:-position.z,z:position.y});
           if(spot)void drops.report({x:spot.x,y:spot.z+.3,z:-spot.y},weapon,rounds,persist,true);
           else void drops.report(position,weapon,rounds,persist);
          };
          pedestrians.onDropMoney=(position,amount)=>moneyDrops.drop(position,amount);
          pedestrians.onRecruit=ped=>mission?.playerRecruited(ped);
          pedestrians.acceptGroupOrder=follow=>mission?.playerGroup.orderFollowers(follow)??true;
          pedestrians.onScriptAttractorScan=ped=>mission?.scanScriptAttractor(ped);
          pedestrians.usingScriptAttractor=ped=>mission?.usingScriptAttractor(ped)??false;
          pedestrians.mapAttractorOccupied=key=>!!mission?.mapAttractorOccupied(key);
          pedestrians.onMapAttractorNotice=(ped,effect,instant)=>{
           const candidate=pedestrians?.scriptAttractorCandidate(ped);
           return !!candidate&&!!mission?.noticeMapAttractor(ped,effect,candidate,instant);
          };
          pedestrians.onMapAttractorApproachBlocked=ped=>mission?.cancelMapAttractorApproach(ped);
          pedestrians.resolveScriptPed=handle=>{const ped=mission?.pedByHandle(handle);return ped==='player'?ped:onFoot(ped);};
          pedestrians.isScriptObjectCollider=handle=>scriptObjectViews?.objectForCollider(handle)!==undefined;
          pedestrians.wanderSightObstacle=collider=>{
           const kind=scriptGroundSurfaceKind(collider);
           return kind==='building'||kind==='object'||(kind===undefined||kind==='unknown')&&(collider.parent()?.isFixed()??true);
          };
          pedestrians.scriptObjectWalkRoundFootprint=(handle,originY)=>scriptObjectViews?.walkRoundFootprint(handle,originY);
          pedestrians.resolveScriptArrestRider=handle=>{
           const rider=asRider(mission?.pedByHandle(handle));
           return rider&&!rider.offset&&isScriptCar(rider.car)?rider:undefined;
          };
          pedestrians.playerChat=ped=>{const chat=playerTasks.chat;return chat&&onFoot(mission?.pedByHandle(chat.partner))===ped?chat.task:undefined;};
          pedestrians.onScriptPhone=ped=>phoneFor(ped).use(true);
          pedestrians.resolveScriptVehicle=handle=>{
           const m=mission,entity=m?.vehicles.exists(handle)?m.vehicles.entity(handle):undefined;
           if(!m||!entity)return undefined;
           const driverIsFree=()=>!(entity as ScriptCar).occupied&&!m.peds.seatTaken(handle,'driver');
           const board=(ped:Pedestrian,seat:number|'driver')=>{
            const h=m.peds.handleOf(ped);
            if(h===undefined||m.vehicles.entity(handle)!==entity||(entity as ScriptCar).disposed||(entity as ScriptCar).wrecked)return false;
            if(seat==='driver'?!driverIsFree():passengerSeatTaken(entity,seat))return false;
            m.peds.warpIntoCar(h,handle,seat);
            return true;
           };
           // A bike (BMX INTRO1's homies ride, and the motorbikes) has a driver's saddle and one pillion, each got on
           // from the side, the jump-on clip's end short of the seat when the clips are in and a unit out otherwise.
           if(!isScriptCar(entity)){
            const bike=entity as import('./simulation/WorldBike').WorldBike;
            if(typeof bike.seat!=='function'||!bike.body)return undefined;
            return {
             alive:()=>m.vehicles.exists(handle)&&!bike.wrecked,
             entity:()=>m.vehicles.exists(handle)?scriptVehicleAttackTarget(bike):undefined,
             seatFor:seat=>seat==='driver'?(driverIsFree()?'driver':undefined):availablePassengerSeat(bike,seat,isScriptBike(bike)?bike.maximumPassengers:1),
             doorPoint:(rider,from)=>{
              const seat=bike.seat();if(!seat)return undefined;
              if(rider==='driver'&&!bike.quad)return bikeMount.scriptDriverDoor(bike,seat,from,
               c=>(c.parent()?.isFixed()??true)||scriptObjectViews?.objectForCollider(c.handle)!==undefined,
               c=>{
                const handle=c.parent()?.handle;
                return handle!==undefined&&!!(fleet?.carByBody(handle)||fleet?.vehicleByBody(handle));
               });
              const sides=(['left','right'] as const).map(side=>{
               const local=bikeMount.sidePoint(bike,side)??{x:seat.x+(side==='left'?-1:1),y:seat.y,z:seat.z};
               return bike.quad?bike.worldPoint(local):bikeDoorApproachPoint(bike.body.translation(),bike.body.rotation(),local,bike.nativeBody.boundsMax);
              });
              const w=sides.reduce((a,b)=>Math.hypot(a.x-from.x,a.z-from.z)<=Math.hypot(b.x-from.x,b.z-from.z)?a:b);
              return {x:w.x,y:w.y,z:w.z};
             },
             board,
            };
           }
           const car=entity;
           return {
            alive:()=>m.vehicles.exists(handle)&&!car.wrecked,
            entity:()=>m.vehicles.exists(handle)?car:undefined,
            seatFor:(seat,from)=>seat==='driver'?(driverIsFree()?'driver':undefined):availablePassengerSeat(car,seat,car.scriptPassengerCapacity,from),
            doorPoint:seat=>{const local=carEntry.seatDoorPoint(car,seat);if(!local)return undefined;const w=car.worldPoint(local);return {x:w.x,y:w.y,z:w.z};},
            routeToDoor:(from,door,route)=>pedestrians!.carDoorRoute(car,from,door,route),
            board,
           };
          };
          pedestrians.otherVehicleForBody=handle=>{
           const vehicle=fleet?.vehicleByBody(handle);if(vehicle&&!vehicle.disposed)return scriptVehicleAttackTarget(vehicle);
           for(const plane of fleet?.planes??[])if(!plane.disposed&&plane.body.handle===handle)return scriptVehicleAttackTarget(plane);
           return undefined;
          };
          // CDarkel::RegisterKillNotByPlayer for everyone else's kills: STAT_PEOPLE_WASTED_BY_OTHERS, a recruit of the
          // player's group costing 2 respect (STAT_RECRUITED_GANG_MEMBERS_KILLED), and a gangster's friendly or enemy count.
          pedestrians.onKill=(victim,ped)=>{
           if(victim.byPlayerVehicle)mission?.runtime.game.stats.increment(STAT_PEOPLE_YOUVE_WASTED,1);
           else if(!victim.byPlayer){const stats=mission?.runtime.game.stats;if(stats){if(victim.recruit){stats.decrement(68,2);stats.increment(163,1);}stats.increment(120,1);if(victim.gang!==undefined)stats.increment(victim.gang===1?240:239,1);}}
           if(!victim.byPlayer)return;
           if(sim.playerCollider.isEnabled())gangWars?.addKillToProvocation(victim.gang);
           if(pedTypeAtLeastDealer(victim.pedType)){
            const index=fleet?.populationZoneIndex(),zones=mission?.runtime.game.zones;
            if(index!==undefined)playerKilledADealer(zones?.all[index]??worldZones?.population?.[index]);
           }
           if(!ped){registerKillByPlayer(victim);return;}
           const m=mission,handle=m?.peds.handleOf(ped);
           const modelId=handle===undefined?-1:m?.runtime.world?.pedModelId?.(handle)??-1;
           registerKillByPlayer({...victim,modelId:modelId>=0?modelId:pedestrians?.modelIdOf(ped),chrisCriminal:handle!==undefined&&m?.isChrisCriminal(handle)});
          };
          pedestrians.seatedShot=scriptDriveByWorld.seatedShot;pedestrians.inPlayerGroup=npcInPlayerGroup;
          carEntry.onPassengerKilled=(rider,byPlayer,creator)=>pedestrians?.onKill?.({id:(rider.keep as {id?:number}|undefined)?.id??-1,officer:false,gang:rider.gang,recruit:rider.follow,byPlayer,byPlayerVehicle:creator==='vehicle'});
          const speechSeed=(position:{x:number;z:number})=>Math.abs(Math.floor(position.x*13+position.z*7));
          pedestrians.playerCarEntry=carEntry;
          pedestrians.onDoorSound=recordNpcDoorSound;
          pedestrians.playerVehicleVelocity=()=>{
           const ride=playerRide(),body=ride&&attachedBody(ride);
           return body?.isValid()?body.linvel():undefined;
          };
          // CAEPedSpeechAudioEntity::AddSayEvent says nothing for a ped whose speech a script disabled.
          const speaks=(ped:object)=>mission?.pedSpeechAllowed(ped)??true;
          // CTX_GLOBAL_PAIN_HIGH, or PAIN_ON_FIRE while burning, in the ped's PAIN_A voice (GetPainVoice).
          pedestrians.onPain=(ped,position,onFire)=>{if(speaks(ped))sound.nativeEngine?.pedSpeech(ped,{x:position.x,y:-position.z,z:position.y},'pain',speechSeed(position),{voice:painVoice(false,(ped as {pedType?:string}).pedType),context:onFire?'onFire':'high'});};
          pedestrians.onFlee=(ped,position)=>{if(speaks(ped))sound.nativeEngine?.pedSpeech(ped,{x:position.x,y:-position.z,z:position.y},'flee',speechSeed(position));};
          pedestrians.onThreat=(ped,position)=>{if(speaks(ped))sound.nativeEngine?.pedSpeech(ped,{x:position.x,y:-position.z,z:position.y},'threat',speechSeed(position));};
          pedestrians.onGreet=(ped,position)=>{if(speaks(ped))sound.nativeEngine?.pedSpeech(ped,{x:position.x,y:-position.z,z:position.y},'greet',speechSeed(position));};
          pedestrians.onFootstep=(ped,position,move,foot)=>sound.pedFootstep(ped,position,move,foot);
          pedestrians.onCrunch=(ped,position)=>sound.nativeEngine?.pedCrunch(ped,{x:position.x,y:-position.z,z:position.y});
          pedestrians.onCarCrunch=car=>sound.nativeEngine?.vehicle(car,car.modelId)?.addAudioEvent(AE.pedCrunch);
          pedestrians.onPlayerCarKill=(time,frequency)=>{mission?.runtime.game.pads.startShake(0,time,frequency,0,gameTimeMs);};
          // Car colliders do not touch peds in the solver, so the strike reports its own collision sound, both ways.
          pedestrians.onCarPedCollision=(car,handle,point,normal,carImpulse,pedImpulse)=>{const c=sound.nativeEngine?.collisions;if(!c)return;
           const pos={x:point.x,y:-point.z,z:point.y},n={x:normal.x,y:-normal.z,z:normal.y},ped={key:handle,surface:SURFACE.ped};
           c.reportCollision(carCollider(car),ped,pos,n,carImpulse,1);c.reportCollision(ped,carCollider(car),pos,{x:-n.x,y:-n.y,z:-n.z},pedImpulse,1);};
          pedestrians.onWaterCannonSmoke=(p,v)=>worldFx.waterCannon.pedSmoke([p.x,p.y,p.z],[v.x,v.y,v.z]);
          pedestrians.isShootThrough=hit=>worldFx.isShootThrough(hit);
          worldFx.onDanger=(plane,radius)=>{const at=()=>!plane.disposed&&fleet?.planes.has(plane)?plane.body.translation():undefined;pedestrians?.danger(at,radius,plane.occupied?'player':plane.policeHeli&&plane.modelId===POLICE_HELI_MODEL?'cop':undefined);};
          pedestrians.rain=()=>weatherStarted?weather.rain:0;
          const populationInfoAt=(x:number,z:number)=>{
            if(!worldZones)return;
            const {zoneInfoIndex}=worldZoneAt(worldZones,[x,-z,sim.player.position.y]);
            return mission?.scriptZoneInfo(zoneInfoIndex)??worldZones.population?.[zoneInfoIndex];
          };
          // Strongest gang at the node, shared by fallback street parties and drive-by attack cars.
          const turfAt=(x:number,z:number)=>{
            const strengths=populationInfoAt(x,z)?.gangStrength;
            if(!strengths)return undefined;
            let gang=-1,strength=0;
            strengths.forEach((value,index)=>{if(value>strength){strength=value;gang=index;}});
            return strength>0?{gang,strength}:undefined;
          };
          pedestrians.ambientCrimeEnabled=()=>mission?.runtime.game.enableAmbientCrime??true;
          pedestrians.gangTurf=turfAt;pedestrians.dontCreateRandomGangMembers=()=>!!mission?.runtime.game.population.dontCreateRandomGangMembers;pedestrians.onlyCreateRandomGangMembers=()=>!!mission?.runtime.game.population.onlyCreateRandomGangMembers;
          pedestrians.streamGangCars=needed=>fleet?.streamGangCars(needed);
          pedestrians.pendingVehicleModels=()=>fleet?.pendingVehicleModels()??0;
          pedestrians.gangsNeeded=(x,z)=>{
            const strengths=fleet?.populationGangStrengths()??populationInfoAt(x,z)?.gangStrength;
            if(!strengths)return 0;
            let mask=strengths.reduce((mask,value,index)=>value!==0?mask|(1<<index):mask,0);
            if(CHEATS.isActive('gangLand'))mask|=0xff;
            // CGangWars::TellStreamingWhichGangsAreNeeded: the attacking gang within 150 units of the point of attack.
            if(gangWars&&gangWars.state2!==0&&Math.hypot(gangWars.pointOfAttack.x-x,gangWars.pointOfAttack.y+z)<150)mask|=1<<gangWars.gang1;
            return mask;
          };
          pedestrians.dealerTurf=(x,z)=>populationInfoAt(x,z)?.dealerStrength;
          pedestrians.dealerSlot=()=>fleet?.dealerSlot();
          pedestrians.populationOutside=()=>render.lighting.area===0;
          void Promise.all([import('./assets/includedGreenwood'),import('./simulation/WorldCar'),import('./assets/worldRoadMaterials'),import('./simulation/WorldFleet')]).then(async([{loadIncludedGreenwood},{WorldCar},{loadWorldRoadMaterials},{WorldFleet}])=>{
            // CAutomobile's fake physics rests only an abandoned car: one a script ped sits at the wheel of is STATUS_PHYSICS.
            WorldCar.hasDriverPed=car=>{for(const r of scriptRiders)if(r.car===car&&r.seat==='driver'&&!r.offset&&!r.gone&&r.health>0)return true;return false;};
            void import('./simulation/WorldBike').then(({WorldBike})=>{
             // A bike with a scripted driver stays awake as its driving task runs.
             WorldBike.hasDriverPed=bike=>{
              for(const rider of scriptRiders)if(rider.car===(bike as unknown)&&rider.seat==='driver'&&!rider.gone&&rider.health>0)return true;
              return false;
             };
             WorldBike.hasPassengerPed=bike=>{
              if(playerPassenger?.car===(bike as unknown))return true;
              for(const rider of scriptRiders)if(rider.car===(bike as unknown)&&rider.seat!=='driver'&&!rider.gone)return true;
              return false;
             };
             WorldBike.ridingSkill=()=>Math.min(1000,(mission?.runtime.game.stats.get(STAT_BIKE_SKILL)??0)/1000);
             WorldBike.playerHopStats=()=>{
              const stats=mission?.runtime.game.stats;
              return stats?{fat:stats.get(21),cyclingSkill:stats.get(230)}:undefined;
             };
             WorldBike.playerPedalPower=()=>{
              const stats=mission?.runtime.game.stats;
              return bmxPlayerPedalPower(stats?.get(21)??0,stats?.get(22)??100,stats?.get(23)??0,stats?.get(230)??0);
             };
             WorldBike.riderStaysOn=()=>!!mission?.runtime.game.playerInfo.stayOnBike;
             WorldBike.playerOnStairs=()=>{
              const p=sim.player.position;
              return cullZones.playerOnStairs([p.x,-p.z,p.y]);
             };
             WorldBike.scriptPassengerStaysOn=bike=>scriptPillion(bike)?.stayOnBike===true;
             WorldBike.onScriptPassengerKnockedOff=(bike,clip,velocity)=>{
              const m=mission,pillion=scriptPillion(bike);
              if(!m||!pillion||pillion.health<=0)return;
              const handle=m.peds.handleOf(pillion);
              if(handle===undefined)return;
              const spot=bike.passengerKnockOffSpot();
              if(!spot)return;
              m.peds.detachFromCar(handle,toNative(spot),entity=>{
               const ped=onFoot(entity);
               if(ped)pedestrians?.knockOffBike(ped,bike,clip,velocity);
              });
             };
             WorldBike.onKnockedOff=clip=>{
              const view=render.nativeCharacter;
              if(!view?.hasReaction(clip)||sim.player.health<=0)return;
              const fall=view.reactionDuration(clip)??1,getUp=playerFall(view,clip);
              sim.knockdown=fall+.5+getUp;sim.knockdownGetUp=playerGetUp=getUp;
              view.playReaction(clip,fall+.5);
             };
             WorldBike.riderClipSeconds=(block,clip)=>carEntry.clips.peek(block,clip)?.duration;
             WorldBike.hopClipSeconds=model=>{
              const group=model===509?'choppa':model===510?'mtb':'bmx';
              return carEntry.clips.peek(group,`${group.toUpperCase()}_bunnyhop`)?.duration;
             };
            });
            // CVehicle::SetDriver and RemoveDriver's freebies (nativeFreebies). The weapon goes through
            // DoesPlayerWantNewWeapon(type, true): taken only into an empty slot or onto the same weapon; with another
            // weapon in the slot the cop car's shotgun becomes GrantAmmo on it (which feeds whatever the slot holds) and
            // the Caddy's golf club is not given.
            WorldCar.onFreebie=(_car,freebie)=>{
             if(freebie.kind==='health')addPlayerHealth(freebie.amount);
             else if(freebie.kind==='money')sim.money+=freebie.amount;
             else if(freebie.kind==='armour')sim.player.armour=Math.max(mission?.runtime.game.playerInfo.maxArmour??100,sim.player.armour);
             else if(freebie.kind==='calories'){const stats=mission?.runtime.game.stats;if(stats?.player)stats.increment(STAT_CALORIES,freebie.amount);else addPlayerHealth(freebie.amount);}
             else{
              const inv=weapons.inventory,held=inv.inSlot(inv.slotOf(freebie.weapon));
              if(held!==undefined&&held!==freebie.weapon){if(freebie.weapon===WEAPON.shotgun)inv.grantAmmo(held,freebie.ammo);}
              else{const before=inv.selected;if(inv.give(freebie.weapon,freebie.ammo)&&inv.selected!==before)void weaponView.equip(inv.selected);}
             }
            };
            const [assets,road]=await Promise.all([loadIncludedGreenwood(`${import.meta.env.BASE_URL}play/vehicles/greenwood/`),loadWorldRoadMaterials(`${import.meta.env.BASE_URL}play/world/`)]);if(!alive)return;worldFx.surfaces=road.records;roadSurfaces=road;surfaceAudio??={byId:road.audio,warnings:[]};
            const x=2491,z=1680,hit=sim.world.castRay(new RAPIER.Ray({x,y:80,z},{x:0,y:-1,z:0}),100,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
            if(!hit)throw new Error('No native road surface for the Greenwood.');
            // CAutomobile::VehicleDamage: ramming a manned law car gives the player a star.
            WorldCar.onPlayerRammedLaw=()=>law.setLevelNoDrop(1);WorldCar.onPlayerDamagedLaw=()=>law.setLevelNoDrop(1);
            // CAutomobile::VehicleDamage's crash shake on the player's pad.
            WorldCar.onPlayerCarShake=(time,frequency,delayMs)=>{mission?.runtime.game.pads.startShake(0,time,frequency,delayMs,gameTimeMs);};
            WorldCar.onRoadShake=(suspension,roughness,speed,mass,timeStep)=>{const shake=roadShake({suspension,roughness,speed,mass,timeStep,timeMs:gameTimeMs});if(shake)mission?.runtime.game.pads.startShake(0,shake.time,shake.frequency,0,gameTimeMs);};
            // FlyingControl's wind: CWeather::WindDir once the weather runs.
            WorldPlane.windDir=WorldCar.hovercraftWindDir=()=>weatherStarted?weather.windDir:{x:0,y:0,z:0};
            worldCar=new WorldCar(sim,render.scene,assets,{x,y:80-hit.timeOfImpact+1,z},road);worldCar.driverless=true;
            worldCar.waterLevel=(x,y,z,touching,normal)=>render.lighting.water.levels?.level(x,y,z,touching,normal);
            fleet=new WorldFleet(sim,render.scene,road,worldCar,new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href);fleet.waterLevel=(x,y,z,touching,normal)=>render.lighting.water.levels?.level(x,y,z,touching,normal);fleet.outside=()=>render.lighting.area===0;fleet.sphereVisible=(x,y,z)=>new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(render.camera.projectionMatrix,render.camera.matrixWorldInverse)).containsPoint(new Vector3(x,y,z));fleet.setGenerators(worldGenerators);if(worldZones)fleet.setZones(worldZones);fleet.onImpound=car=>impoundCar?.(car);fleet.onNetworkCarDamage=(id,hit)=>party.sendCarHit(id,hit);if(party.isJoined)fleet.setNetworkAuthority(party.isHost);
            // A mission can deliver a closer ride between prompt searches.
            // Refresh at the next draw, preserving the icon until then for a tap already in flight.
            if(touch)fleet.onVehicleAdded=vehicle=>{if(vehicle.distance()<ENTRY_RANGE)nextEntrySearchMs=0;};
            fleet.keepConvoyVehicle=car=>scriptCars.keepsConvoyVehicle(car);
            fleet.isScriptGround=isScriptGround;
            fleet.isRoadblockMapGeometry=collider=>{
             const kind=scriptGroundSurfaceKind(collider);return kind==='building'||kind==='dummy';
            };
            fleet.roadblockPeds=function*(){
             if(sim.playerBody.isEnabled()&&sim.playerCollider.isEnabled()){
              const p=sim.player.position;
              yield {handle:sim.playerCollider.handle,position:{x:p.x,y:p.y+PED_ORIGIN_HEIGHT,z:p.z}};
             }
             yield* pedestrians?.roadblockPedOrigins()??[];
            };
            fleet.roadblockObjects=function*(){
             yield* scriptObjectViews?.roadblockObjectOrigins(mission?.scriptObjects()??[])??[];
             yield* importedScene?.uprootedObjectOrigins()??[];
            };
            fleet.scriptGroundReady=(x,z)=>sceneInBroadPhase===importedScene&&(sim.collisionLoaded?.(x,z)??true);
            fleet.railLightingSources=()=>importedScene?.area===0&&sceneInBroadPhase===importedScene?importedScene.sources:undefined;
            // ClearSpaceForMissionEntity's ped removals reach the crowd once it exists.
            fleet.clearPed=handle=>pedestrians?.removeDeletableCollider(handle)??false;
            fleet.canClearPed=handle=>pedestrians?.isDeletableCollider(handle)??false;
            fleet.vehicleClearanceProtected=vehicle=>{
             if(carEntry.car===vehicle&&carEntry.active||bikeMount.bike===vehicle&&bikeMount.active||playerAttached?.car===vehicle)return true;
             // The script's seat exists while the browser is still loading the character model.
             const handle=mission?.vehicles.handleOf(vehicle);
             if(handle!==undefined&&mission?.peds.ridersOf(handle).length)return true;
             for(const rider of scriptRiders)if(rider.car===vehicle&&!rider.offset&&!rider.gone)return true;
             return false;
            };
            // CCarGenerator's hot-dog van brings its vendor, and his brain.
            fleet.onHotdogVan=car=>{try{mission?.hotdogVan(car);}catch(error){console.warn('Hot-dog vendor',error);}};
            fleet.takeCustomPlate=model=>{
             const game=mission?.runtime.game,plate=game?.customPlates.get(model);
             if(!plate?.spawn)return game?.takeCustomPlate(model,plate);
            };
            fleet.plateWeatherRegion=()=>weather.region;
            fleet.customPlateDesign=model=>mission?.runtime.game.customPlates.get(model)?.design;
            fleet.riotsHere=riotsHere;fleet.raining=()=>weatherStarted&&weather.rainyWeatherType;fleet.carDensity=()=>(mission?.trafficCarDensity()??1)*(cullZones.fewerCars?Math.fround(.6):1);
            traffic=new WorldTraffic(sim,fleet,new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href,()=>sceneInBroadPhase?.sources);
            traffic.roadStandoff=scriptCars.roadStandoff;
            traffic.scriptParkingActive=()=>scriptCars.hasActiveParking();
            // A phone drives the traffic beyond 60 units on rails (measured: four of six cars, a sixth of the frame's CPU).
            if(touch)traffic.physicsRadius=60;
            police=new WorldPolice(sim,fleet,law,carEntry.clips,new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href);if(worldZones)police.zones=worldZones;police.noPoliceZone=()=>cullZones.noPolice;police.playerCloseInZone=()=>cullZones.camCloseInForPlayer;
            police.onDoorSound=recordNpcDoorSound;
            police.isSeatedGroupFollower=populationSeatIsGroupFollower;
            police.isSeatForcedToDieInCar=populationSeatForcedToDieInCar;
            police.onSeatVehicleEvent=recordPopulationSeatVehicleEvent;
            police.onWreckOccupant=registerPopulationWreckOccupant;
            police.onSeatDiesAfterExit=(car,model,position,corpse,seat)=>spawnPopulationCorpse(seat,model,position,car.heading(),!!corpse.scorched,corpse);
            police.roadblockPlayerCentre=()=>{
             const remote=sim.streamingFocus?.();if(remote)return remote;
             const ride=playerRide();
             return ride&&!ride.disposed?(isScriptCar(ride)?ride.car.body:ride.body).translation():undefined;
            };
            police.roadStandoff=scriptCars.roadStandoff;
            traffic.weaveTraffic=police.weaveTraffic=weaveTraffic;
            traffic.roadHazards=police.roadHazards=roadHazards;
            traffic.spawnPatrol=(position,heading,speedCode,canPublish)=>police!.spawnPatrol(position,heading,speedCode,canPublish);
            traffic.patrolMotorcycle=()=>police?.patrolMotorcycle();
            traffic.patrolCarModel=()=>police?.defaultPoliceCar();
            police.copBikesDisabled=()=>mission?.runtime.game.disableCopBikes??false;
            void import('./simulation/WorldEmergency').then(({WorldEmergency})=>{
             if(!alive||!fleet||emergency)return;
             emergency=new WorldEmergency(sim,fleet,carEntry.clips,scriptCars,new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href);
             emergency.onDoorSound=recordNpcDoorSound;
             emergency.isSeatedGroupFollower=populationSeatIsGroupFollower;
             emergency.isSeatForcedToDieInCar=populationSeatForcedToDieInCar;
             emergency.onSeatVehicleEvent=recordPopulationSeatVehicleEvent;
             emergency.onWreckOccupant=registerPopulationWreckOccupant;
             emergency.onSeatDiesAfterExit=(car,model,position,corpse,seat)=>spawnPopulationCorpse(seat,model,position,car.heading(),!!corpse.scorched,corpse);
             if(worldZones)emergency.zones=worldZones;emergency.wanted=()=>law.level;emergency.outside=()=>render.lighting.area===0;
             emergency.enabled=()=>!cutscenes?.running&&!gangWars?.dontCreateCivilians()&&(mission?.runtime.game.allowEmergencyServices??true);emergency.peds=()=>[...(pedestrians?.positions()??[]),sim.player.position];emergency.playerCar=()=>worldCar;
             emergency.gameLogicBusy=()=>gameLogic.state!==GAMELOGIC_STATE_PLAYING||gameLogic.skipState===SKIP_IN_PROGRESS;
             emergency.canSpawn=(point,radius)=>populationOutsideView(render.camera,point,radius);emergency.fires=weapons.fires;
             emergency.modelStats=model=>pedestrians?.pedModelStats(model);
             emergency.onCrewKilled=(_car,_seat,_model,creator,pedType)=>pedestrians?.onKill?.({id:-1,...pedTypeInfo({pedType}),byPlayer:creator==='ped',byPlayerVehicle:creator==='vehicle'});
             emergency.onCrewDiesOut=(car,model,corpse)=>evictPopulationCorpse(car,model,corpse,emergency?.driverOf(car)?.populationSeat);
             emergency.onCrewSeated=seatPopulationCrew;
             emergency.crowd={dead:()=>pedestrians?.deadPeds()??[],exists:id=>!!pedestrians?.pedExists(id),spawnCrew:async(model,position,heading,crew,vitals,seat)=>{
              if(!seat)return pedestrians?.spawnCrew(model,position,heading,crew,vitals)??false;
              const ped=await spawnPopulationFromSeat(seat,position,async()=>{
               let created:Pedestrian|undefined;
               await pedestrians?.spawnCrew(model,position,heading,crew,vitals,ped=>{created=ped;});
               return created;
              });
              return ped?.id??false;
             },
              orders:(id,orders)=>pedestrians?.crewOrders(id,orders),crewState:id=>pedestrians?.crewState(id),holdDead:id=>pedestrians?.holdDead(id),revive:id=>!!pedestrians?.revive(id),
              lookAtCasualty:(id,casualty)=>pedestrians?.crewLookAtCasualty(id,casualty),setCrewHeading:(id,heading)=>pedestrians?.setCrewHeading(id,heading),
              board:boardPopulationCrew,release:unit=>pedestrians?.releaseCrew(unit)};
            }).catch(error=>{if(alive)hud.message(`Emergency services could not load: ${error instanceof Error?error.message:String(error)}`);});
            traffic.noSpawn=()=>!!cutscenes?.running||!!gangWars?.dontCreateCivilians();
            traffic.holdMotorcycle=bike=>bikeMount.bike===bike&&bikeMount.active||bikeApproach?.bike===bike;
            police.activePoliceBikes=()=>traffic?.activePoliceBikes()??0;
            traffic.policeBikeTarget=()=>{
             const ride=playerRide(),body=ride&&!ride.disposed?ride.car.body:undefined;
             const v=body?.linvel(),q=body?.rotation(),p=body?.translation()??sim.player.position;
             const foot=body?undefined:sim.playerVelocity();
             return {wanted:law.level,chase:!!law.level&&!law.native.backOff&&!cullZones.noPolice&&!!fleet?.outside(),
              closeInZone:cullZones.camCloseInForPlayer&&!!fleet?.outside(),
              footSpeed:foot?Math.hypot(foot.x,foot.y,foot.z)/50:0,
              position:{x:p.x,y:p.y,z:p.z},vehicle:v&&q?{speed:Math.hypot(v.x,v.y,v.z)/50,upsideDown:1-2*(q.x*q.x+q.z*q.z)<=-.9}:undefined};
            };
            const mountedPoliceTasks=new WeakMap<import('./simulation/WorldBike').WorldBike,ReturnType<typeof newScriptDriveBy>>();
            const dismountedPoliceSources=new WeakMap<object,{position:()=>{x:number;y:number;z:number}|undefined}>();
            let policeSidearm:import('./weapons/assets').WeaponAssets['asset'],policeSidearmLoading=false;
            occupants.motorcycleAttackPose=bike=>{
             const attack=mountedPoliceTasks.get(bike),aim=attack?.aimPoint;
             if(!attack||!aim)return;
             const p=bike.body.translation(),clip=copBikeDriveByClip(bike.heading(),Math.atan2(p.x-aim.x,p.z-aim.z));
             const animation=clip&&carEntry.clips.peek('cop_dvbyz',clip);
             if(clip&&animation)return {clip,animation,seconds:Math.min(attack.poseSeconds,animation.duration),gun:policeSidearm};
            };
            traffic.policeBikeDriveBy=(bike,dt,engaged,shooter)=>{
             if(!engaged||!shooter||sim.player.health<=0){mountedPoliceTasks.delete(bike);return 0;}
             const data=weapons.native,info=data&&nativeWeaponInfo(data,23);
             if(!data||info?.fire!=='instant')return 0;
             let task=mountedPoliceTasks.get(bike);
             if(!task||task.finished){
              task=newScriptDriveBy({kind:'ped',handle:1,offset:{x:0,y:0,z:0}},50,50,false,8);
              mountedPoliceTasks.set(bike,task);
             }
             if(!policeSidearm&&!policeSidearmLoading){
              policeSidearmLoading=true;
              void import('./weapons/assets').then(m=>m.openWeaponAssets(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href))
               .then(catalog=>catalog.load(23)).then(({asset})=>{policeSidearm=asset;})
               .catch(error=>{if(alive)hud.message(`Mounted police weapon could not load: ${String(error)}`);});
             }
             const identity=shooter.damageSource;
             stepScriptDriveBy(task,bike,info,nativeWeaponReloadMs(data,info)/1000,dt,scriptDriveByWorld,
              {...shooter,accuracy:60,mountedPosition:()=>{
               const dismounted=identity&&dismountedPoliceSources.get(identity);
               return dismounted?dismounted.position():shooter.mountedPosition?.();
              }});
             return task.shotThisStep?1:0;
            };
            traffic.onMotorcyclistLeaves=(bike,rider,identity)=>{
             const foot=bike.exitFoot();if(!foot)return;
             const model=occupants.driverModel(bike),heading=bike.heading();
             const officer=bike.modelId===COP_BIKE_MODEL;
             if(bike.wrecked||rider.health<=0)void pedestrians?.spawnDead(model,foot,heading,undefined,false,bike.wrecked,{armour:rider.armour,accounted:rider.deathAccounted});
             else if(officer){
              let pending=true,ped:Pedestrian|undefined;
              dismountedPoliceSources.set(identity,{position:()=>{
               if(pending)return foot;
               if(ped&&ped.health>0&&pedestrians?.hasPed(ped))return ped.body.translation();
              }});
              void spawnPoliceOfficer(undefined,COP_BIKER_MODEL,law.level>1?22:3,foot,heading,undefined,60,undefined,{health:rider.health,armour:rider.armour??0},undefined,bike)
               .then(officer=>{ped=officer;})
               .catch(error=>{if(alive)hud.message(`Motorcycle officer could not dismount: ${String(error)}`);})
               .finally(()=>{pending=false;});
             }
             else pedestrians?.spawnFleeing(model,foot,heading,undefined,undefined,{health:rider.health,armour:rider.armour??0},ped=>{if(ped)ped.lastVehicle=bike;});
            };
            traffic.onMotorcyclistKilled=(bike,creator)=>pedestrians?.onKill?.({id:-1,...pedTypeInfo({pedType:bike.modelId===COP_BIKE_MODEL?'COP':pedestrians?.pedModelStats(occupants.driverModel(bike))?.pedType??'CIVMALE'}),byPlayer:creator==='ped',byPlayerVehicle:creator==='vehicle'});
            // CEventVehicleOnFire: the random driver's decision is TASK_COMPLEX_LEAVE_CAR_AND_FLEE (R_Norm/R_Tough/R_Weak.ped),
            // CTaskComplexLeaveAnyCar then CTaskComplexSmartFleeEntity 15 units from the car.
            traffic.onDriverVehicleEvent=(car,event)=>recordRiderVehicleEvent(borrowedTrafficDrivers.get(car),event);
            traffic.onWreckDriver=(car,pedType)=>registerWreckOccupant(occupants.driverModel(car),pedType,borrowedTrafficDrivers.get(car));
            traffic.onFire=car=>{
             const vehicle=()=>car.disposed?undefined:car.car.body.translation();
             fleeTrafficCar(car,15,car.car.body.translation(),vehicle);
            };
            traffic.driverFireTask=car=>{
             const rider=borrowedTrafficDrivers.get(car),handle=rider&&mission?.peds.handleOf(rider);
             if(handle!==undefined&&seatedGroupFollower(handle))return TASK.none;
             return burningVehicleResponse(rider?.decisionMaker??pedestrians?.pedModelStats(occupants.driverModel(car))?.decisionMaker);
            };
            traffic.driverForcedToDieInCar=car=>{
             const rider=borrowedTrafficDrivers.get(car),handle=rider&&mission?.peds.handleOf(rider);
             return handle!==undefined&&mission?.forcesDeathInCar(handle)===true;
            };
            traffic.onParked=car=>{
             const driver=traffic?.driverOf(car);
             carEntry.evictDriver(car,(position,heading)=>spawnTrafficDriverOnFoot(car,position,settled=>pedestrians?.spawnParkedDriver(driver?.model??occupants.driverModel(car),position,heading,undefined,driver?.vitals,settled)));
             if(playerPassenger?.car===car)passengerExitPending=true;
            };
            // CEventVehicleDamageCollision from the player's car: the driver's decision maker draws nothing, a flee-scene
            // drive or CTaskComplexRoadRage (R_Norm/R_Tough/R_Weak.ped rows for event 73).
            traffic.driverModel=car=>occupants.driverModel(car);traffic.driverStats=car=>pedestrians?.pedModelStats(occupants.driverModel(car));
            if(pedestrians){
             pedestrians.seatedPolicePopulation=()=>police?.seatedCopCount()??0;
             pedestrians.seatedPopulation=function*(assignedOnly){
              const crowd=pedestrians;if(!crowd)return;
              for(const vehicle of traffic?.populationVehicles()??[]){
               if(isScriptCar(vehicle)&&scriptRiderInSeat(vehicle,'driver'))continue;
               const modelRef=assignedOnly?occupants.assignedDriverModel(vehicle):occupants.driverModel(vehicle);
               if(modelRef===undefined)continue;
               const pedType=vehicle.modelId===COP_BIKE_MODEL?'COP':crowd.pedModelStats(modelRef)?.pedType;
               yield {pedType,modelRef};
              }
              if(driveby)yield* driveby.seatedPopulation();
              for(const {who} of carEntry.populationExits()){
               const pedType=who.officer?'COP':who.populationSeat?.pedType;
               yield {...(pedType?{pedType}:who.gang!==undefined?{gang:who.gang}:{pedType:crowd.pedModelStats(who.model)?.pedType}),modelRef:who.model};
              }
              for(const rider of scriptRiders){
               if(rider.gone||rider.car.disposed||rider.populationSeat||borrowedTrafficDrivers.get(rider.car)===rider)continue;
               yield {pedType:rider.pedType??crowd.pedModelStats(rider.model)?.pedType,modelRef:rider.model};
              }
              for(const rider of carEntry.populationPassengers()){
               const keep=rider.keep as {pedType?:string}|undefined;
               yield {pedType:keep?.pedType??(rider.gang===undefined?crowd.pedModelStats(rider.modelRef)?.pedType:undefined),gang:rider.gang,modelRef:rider.modelRef};
              }
             };
            }
            traffic.onDriverKilled=(car,creator)=>pedestrians?.onKill?.({id:-1,...pedTypeInfo({pedType:pedestrians?.pedModelStats(occupants.driverModel(car))?.pedType??'CIVMALE'}),byPlayer:creator==='ped',byPlayerVehicle:creator==='vehicle'});
            traffic.driverDecisionMaker=car=>(isScriptCar(car)?traffic?.escapeDriverInSeat(car)?.decisionMaker:undefined)??pedestrians?.decisionMakerOf(occupants.driverModel(car));
            traffic.driverGunshotRelationship=(type,shot)=>pedestrians?.driverGunshotRelationship(type,shot);
            traffic.playerOnMission=()=>!!mission?.playerOnAMission();if(pedestrians)pedestrians.onGunShot=shot=>traffic?.gunShot(shot);
            traffic.onRoadRage=car=>{const driver=traffic?.driverOf(car);return carEntry.evictDriver(car,(position,heading)=>spawnTrafficDriverOnFoot(car,position,settled=>pedestrians?.spawnRoadRage(driver?.model??occupants.driverModel(car),position,heading,undefined,driver?.vitals,settled)));};
            // CTaskComplexDieInCar: the shot driver leaves and dies once the car rests, or dies in his seat while it rolls.
            const spawnTrafficCorpse=(car:ScriptCar,position:{x:number;y:number;z:number},heading:number,corpse?:{armour:number;accounted:boolean;scorched?:boolean})=>
             spawnTrafficDriverOnFoot(car,position,settled=>pedestrians?.spawnDead(occupants.driverModel(car),position,heading,undefined,false,!!corpse?.scorched,corpse,settled));
            traffic.onDriverDiesOut=(car,corpse)=>{
             const who=corpse?.scorched?{model:occupants.driverModel(car),dead:true,scorched:true}:undefined;
             if(carEntry.evictDriver(car,(position,heading)=>spawnTrafficCorpse(car,position,heading,corpse),who))return;
             const seat=car.seat('left');
             spawnTrafficCorpse(car,seat?car.worldPoint(seat):car.car.body.translation(),car.heading(),corpse);
            };
            traffic.onDriverDeadInSeat=(car,dead,scorched)=>{
             occupants.markDeadInSeat(car,dead,scorched);
             const rider=borrowedTrafficDrivers.get(car);
             if(rider)rider.renderScorched=!!scorched;
            };
            // The seated peds a bullet can reach: traffic drivers and police crews (drive-by crews stay with their own module).
            weapons.appendObjectTargets=targets=>{if(mission)scriptObjectViews?.appendAimTargets(mission.scriptObjects(),targets);};
            weapons.seatedPeds=(bikesOnly=false,bodyHandle)=>{const out:SeatedTarget<SeatedVehicle>[]=[];
             const matches=(car:SeatedVehicle)=>bodyHandle===undefined||car.car.body.handle===bodyHandle;
             if(!bikesOnly){const policeCars=new Set(police?.units.map(u=>u.car));
             for(const car of fleet?.cars??[]){
              if(!matches(car)||!car.autopilot||car.occupied||car.driverOut||car.wrecked||policeCars.has(car)||driveby?.covers(car)||emergency?.covers(car))continue;
              const seat=car.seat('left'),rider=borrowedTrafficDrivers.get(car);
              if(seat)out.push({car,seat:0,local:seat,kind:'traffic',pedType:pedestrians?.pedModelStats(occupants.driverModel(car))?.pedType,
               head:occupants.headOf(`driver:${car.car.body.handle}`),noCriticalHits:rider?.noCriticalHits,neverTargeted:rider?.neverTargeted,canBeShot:rider?.canBeShotInVehicle});
             }
             for(const c of police?.crewSeats(bodyHandle)??[])out.push({car:c.car,seat:c.seat,local:c.local,headingOffset:c.headingOffset,kind:'police',pedType:'COP',head:occupants.headOf(`police:${c.car.car.body.handle}:${c.seat}`)});
             for(const c of emergency?.crewSeats(bodyHandle)??[])out.push({car:c.car,seat:c.seat,local:c.local,kind:'emergency',pedType:c.pedType,head:occupants.headOf(`emergency:${c.car.car.body.handle}:${c.seat}`)});
             for(const c of driveby?.crewSeats(bodyHandle)??[])out.push({car:c.car,seat:c.seat,local:c.local,kind:'driveby',activeDriveBy:c.seat===1,pedType:c.car.gang!==undefined?`GANG${c.car.gang+1}`:undefined,head:occupants.headOf(`driveby-${c.seat===0?'driver':'shooter'}:${c.car.car.body.handle}`)});
             for(const c of carEntry.passengerTargets(bodyHandle)){const keep=c.rider.keep as {id?:number;pedType?:string;noCriticalHits?:boolean;neverTargeted?:boolean;canBeShotInVehicle?:boolean}|undefined;out.push({car:c.car,seat:c.seat,local:c.local,headingOffset:c.headingOffset,kind:'passenger',rider:c.rider,crew:c.rider.follow,activeDriveBy:!!c.rider.driveBy,crimeVictim:keep?.id!==undefined?`ped:${keep.id}`:undefined,pedType:keep?.pedType??(c.rider.gang!==undefined?`GANG${c.rider.gang+1}`:undefined),noCriticalHits:keep?.noCriticalHits,neverTargeted:keep?.neverTargeted,canBeShot:keep?.canBeShotInVehicle,head:occupants.headOf(`passenger:${c.car.car.body.handle}:${c.seat}`)});}
             }
             for(const bike of fleet?.bikes??[]){
              if(!bike.ambientRider||bike.disposed||bike.wrecked||!matches(bike))continue;
              const local=bike.riderPose().seat;if(!local)continue;
              const key=`motorcyclist:${bike.body.handle}`;
              const attack=mountedPoliceTasks.get(bike);
              out.push({car:bike,bike:true,seat:0,local,kind:'motorcyclist',activeDriveBy:!!attack&&!attack.finished,pedType:bike.modelId===COP_BIKE_MODEL?'COP':pedestrians?.pedModelStats(occupants.driverModel(bike))?.pedType,
               head:bikesOnly?undefined:occupants.headOf(key),hitSpheres:()=>occupants.hitSpheresOf(key),hitOrigin:()=>occupants.positionOf(key)});
             }
             // A script's peds in every native seat. The shooter's own
             // car is left out by the shot, not here: a drive-by at CJ's car can hit the homies riding with him.
             for(const r of scriptRiders){
              if(r.gone||r.health<=0||r.offset||r.car.disposed||r.car.wrecked||!matches(r.car)||bikesOnly&&!isScriptBike(r.car))continue;
              const handle=mission?.peds.handleOf(r),crew=handle!==undefined&&[...mission!.groups.values()].some(g=>g.isMember(1)&&g.isMember(handle));
              const add=(target:SeatedTarget<SeatedVehicle>)=>out.push({...target,crew,crimeVictim:handle!==undefined?`script-ped:${handle}`:undefined,pedType:pedTypeName(r),activeDriveBy:!!r.driveBy,neverTargeted:r.neverTargeted,canBeShot:r.canBeShotInVehicle});
              const bike=r.car as unknown as import('./simulation/WorldBike').WorldBike;
              if(!isScriptCar(r.car)&&typeof bike.riderPose==='function'){
               const local=r.seat==='driver'?bike.riderPose().seat:bike.backSeat();
               const key=`script:${bike.car.body.handle}:${r.seat==='driver'?'driver':'pillion'}`;
               if(local)add({car:bike,bike:true,seat:r.seat==='driver'?0:r.seat+1,local,kind:'script',rider:r,noCriticalHits:r.noCriticalHits,head:bikesOnly?undefined:occupants.headOf(key),hitSpheres:!bike.quad?()=>occupants.hitSpheresOf(key):undefined,hitOrigin:()=>occupants.positionOf(key)});
               continue;
              }
              // A boat's or an aircraft's riders, every seat: the line's first hit need only be a vehicle.
              const onVessel=vesselSeat(r.car,r.seat);
              if(onVessel){const {vessel,local}=onVessel;add({car:vessel,seat:r.seat==='driver'?0:r.seat+1,local,kind:'script',rider:r,noCriticalHits:r.noCriticalHits,head:occupants.headOf(`script:${vessel.car.body.handle}:${r.seat}`)});continue;}
              if(!isScriptCar(r.car))continue;
              const frame=r.car.seatPose(r.seat);
              add({car:r.car,seat:r.seat==='driver'?0:r.seat+1,...frame,kind:'script',rider:r,noCriticalHits:r.noCriticalHits,head:occupants.headOf(`script:${r.car.car.body.handle}:${r.seat}`)});
             }
             return out;};
            weapons.attachedPeds=()=>{
             const out:AttachedTarget[]=[];
             for(const r of scriptRiders){
              if(r.attachmentId===undefined||r.gone||r.health<=0||r.car.disposed)continue;
              const handle=mission?.peds.handleOf(r),key=scriptRiderPoseKey(r);
              const crew=handle!==undefined&&[...mission!.groups.values()].some(g=>g.isMember(1)&&g.isMember(handle));
              out.push({kind:'attached',attachmentId:r.attachmentId,car:r.car,rider:r,crew,pedType:pedTypeName(r),noCriticalHits:r.noCriticalHits,
               crimeVictim:handle!==undefined?`script-ped:${handle}`:undefined,hitBounds:()=>occupants.hitBoundsOf(key),
               hitSpheres:()=>occupants.hitSpheresOf(key),hitOrigin:()=>occupants.positionOf(key)});
             }
             return out;
            };
            weapons.onAttachedShot=(target,damage,weapon,piece,creator)=>{
             const forceDeath=piece===9&&!target.noCriticalHits&&isInstantHitGun(weapon);
             return hitScriptRider(creator,target.rider as ScriptRider,damage,weapon,creator!=='remote',()=>scriptRiderKilled(target,creator),{forceDeath,piece,friendlyFire:creator==='ped'&&target.crew});
            };
            // Only a script's rider may sit in a boat or aircraft; ambient motorcyclists also use direct ped collision.
            weapons.onSeatedShot=(target,damage,weapon,piece=9,creator='ped',damageFactor)=>{
             const forceDeath=piece===9&&!target.noCriticalHits&&isInstantHitGun(weapon),raw=damageFactor??damage;
             if(target.kind==='script')return hitScriptRider(creator,target.rider as ScriptRider,raw,weapon,creator!=='remote',()=>scriptRiderKilled(target,creator),{forceDeath:damageFactor!==undefined&&forceDeath,piece,friendlyFire:creator==='ped'&&target.crew});
             if(target.kind==='motorcyclist')return hitMotorcyclist(target,raw,weapon,piece,damageFactor!==undefined&&forceDeath,creator);
             const car=target.car as ScriptCar;
             if(target.kind==='traffic')return hitTrafficDriver(car,raw,weapon,piece,damageFactor!==undefined&&forceDeath,creator);
             return target.kind==='passenger'?hitStreetPassenger(target,raw,weapon,piece,forceDeath,creator):hitAmbientCrew(target,raw,weapon,piece,damageFactor!==undefined&&forceDeath,creator);
            };
            if(police)police.onCrewKilled=(_car,_seat,creator)=>pedestrians?.onKill?.({id:-1,officer:true,pedType:'COP',byPlayer:creator==='ped',byPlayerVehicle:creator==='vehicle'});
            if(police)police.onCrewDiesOut=evictPopulationCorpse;
            // CTaskComplexLeaveCarAndFlee (a tyre shot out, R_Weak.ped): CTaskComplexLeaveCar without waiting for the car to
            // slow, then CTaskComplexSmartFleePoint 60 units from where the driver was, for good.
            traffic.onLeaveCarAndFlee=car=>fleeTrafficCar(car,60,car.worldPoint(car.seatPose('driver').local));
            fleet.canChangePopulation=(point,radius)=>populationOutsideView(render.camera,point,radius);
            // Sounding sirens own the lane: pursuit units plus the player's siren.
            traffic.sirens=()=>{
             const out:{position:{x:number;y:number;z:number};velocity:{x:number;y:number;z:number}}[]=[];
             const add=(car:ScriptCar)=>{
              // The fleet can retire a car before its unit roster is pruned.
              if(car.disposed||car.wrecked)return;
              out.push({position:{...car.car.body.translation()},velocity:{...car.car.body.linvel()}});
             };
             for(const u of police?.units??[])if(u.siren)add(u.car);
             for(const u of emergency?.units??[])if(u.car.siren)add(u.car);
             const driven=fleet?.occupied;
             if(driven?.siren)add(driven);
             return out;
            };
            traffic.creationPeds=()=>{const out=pedestrians?.positions()??[];if(!fleet?.occupied)out.push({...sim.player.position});return out;};
            // GenerateOneRandomCar's bearing: TheCamera's forward (its height, and its front across the ground) and the
            // driven vehicle's speed across the ground; FindPlayerSpeed for its last test. Native axes, units a frame.
            const playerVehicleVelocity=()=>{const car=worldCar?.occupied?worldCar:fleet?.occupied,body=car?car.car.body:fleet?.occupiedBike?.body;if(!body)return undefined;
             const l=body.linvel();return {x:l.x/50,y:-l.z/50};};
            traffic.creationView=()=>{const f=render.camera.getWorldDirection(new Vector3()),l=Math.hypot(f.x,f.z)||1;
             return {cameraForwardZ:f.y,cameraFront:{x:f.x/l,y:-f.z/l},vehicleVelocity:playerVehicleVelocity()};};
            traffic.playerVelocity=()=>{const v=playerVehicleVelocity();if(v)return v;const h=sim.player.heading,s=sim.player.speed/50;return {x:Math.sin(h)*s,y:-Math.cos(h)*s};};
            police.canSpawn=(point,radius)=>populationOutsideView(render.camera,point,radius);
            police.loadResponseOfficer=async model=>{
             if(!pedestrians)throw new Error('Police pedestrian assets are not ready.');
             await pedestrians.loadPoliceResponseModel(model);
            };
            police.releaseResponseOfficer=model=>pedestrians?.releasePoliceResponseModel(model);
            police.responseOfficerInUse=model=>pedestrians?.hasPopulationModelReference(model)??false;
            police.responseStreamingBlocked=()=>!pedestrians?.canStreamPopulationModels()||pedestrians.populationStreamingBusy();
            police.loadRoadblockProp=model=>{
             if(!scriptObjectViews)throw new Error('Roadblock object assets are not ready.');
             return scriptObjectViews.roadblockProp(model);
            };
            police.lightRoadblockFire=(position,car)=>weapons.roadblockFire(position,car);
            police.spawnGangRoadblockGuards=(positions,canCreate)=>{
             void pedestrians?.spawnGangRoadblockGuards(positions,canCreate).catch(error=>{
              if(alive)hud.message(`Gang roadblock guard could not load: ${String(error)}`);
             });
            };
            police.camera=()=>{const forward=render.camera.getWorldDirection(render.camera.position.clone());return {position:render.camera.position,forward};};
            police.spawnOfficer=(model,weapon,position,heading,crew,accuracy,lying,vitals,seat,canCreate,lastVehicle,fleeFire)=>{
             void spawnPoliceOfficer(seat,model,weapon,position,heading,crew,accuracy,lying,vitals,canCreate,lastVehicle,fleeFire).catch(error=>{
              if(alive)hud.message(`Police officer could not load: ${String(error)}`);
             });
            };
            police.onUnitDropped=unit=>pedestrians?.releaseCrew(unit);
            police.crew={list:unit=>pedestrians?.footCrew(unit)??[],goTo:(id,point,walk)=>pedestrians?.sendOfficer(id,point,walk),board:boardPopulationCrew};
            police.onCrewSeated=seatPopulationCrew;
            police.onPullFromBike=bike=>{if(!bikeMount.active&&!bikeMount.jacked(bike))bike.pulledOff();};
            void import('./simulation/GangDriveBy').then(({GangDriveBy})=>{
             if(!alive||!fleet||driveby)return;driveby=new GangDriveBy(sim,fleet,new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href);
             driveby.seatedShot=scriptDriveByWorld.seatedShot;
             driveby.bulletLine=scriptDriveByWorld.bulletLine;driveby.hitPed=scriptDriveByWorld.hitPed;driveby.canDamagePlayer=scriptDriveByWorld.canDamagePlayer;driveby.friendlyWithPlayer=scriptDriveByWorld.friendlyWithPlayer;
             driveby.prepareBulletImpact=scriptDriveByWorld.prepareBulletImpact;
             driveby.onCrewKilled=(_car,_seat,gang,creator)=>pedestrians?.onKill?.({id:-1,officer:false,pedType:`GANG${gang+1}`,gang,byPlayer:creator==='ped',byPlayerVehicle:creator==='vehicle'});
             driveby.onCrewDiesOut=(car,model,corpse)=>evictPopulationCorpse(car,model,corpse,driveby?.driverOf(car)?.populationSeat);
             driveby.fireTask=ref=>{
              if(ref&&populationSeatIsGroupFollower(ref))return TASK.none;
              return burningVehicleResponse((ref&&borrowedPopulationSeats.get(ref)?.rider.decisionMaker)??0);
             };
             driveby.isSeatForcedToDieInCar=populationSeatForcedToDieInCar;
             driveby.onSeatVehicleEvent=recordPopulationSeatVehicleEvent;
             driveby.onWreckOccupant=registerPopulationWreckOccupant;
             driveby.exitedShooterPosition=source=>exitedGangShooters.get(source)?.()??carEntry.exitingOccupantPosition(source);
             driveby.onCrewExit=(car,seat,rider,onFoot)=>{
              const crowd=pedestrians,ref=rider.populationSeat;
              if(!crowd)return false;
              const exit=(position:{x:number;y:number;z:number},heading:number)=>{
               if(rider.dead){
                spawnPopulationCorpse(ref,rider.model,position,heading,!!rider.scorched,{armour:rider.vitals?.armour,accounted:!!rider.scorched||rider.deathAccounted},rider.gang);
                return;
               }
               const settled=bindGangShooterExit(rider.damageSource,position);
               void spawnPopulationFromSeat(ref,position,()=>new Promise<Pedestrian|undefined>(resolve=>{
                if(!crowd.spawnParkedDriver(rider.model,position,heading,rider.gang,rider.vitals,ped=>{
                 if(ped){
                  ped.lastVehicle=car;
                  if(onFoot)onFoot(ped);
                  else crowd.startVehicleFireFlee(ped,car);
                 }
                 resolve(ped);
                }))resolve(undefined);
               })).then(ped=>settled?.(ped),error=>{
                settled?.(undefined);
                if(alive)hud.message(`Gang crew could not dismount: ${String(error)}`);
               });
              };
              return seat===0?carEntry.evictDriver(car,exit,rider):carEntry.evictPassenger(car,rider,exit);
             };
             driveby.ignorePlayer=()=>law.native.everybodyBackOff||render.lighting.area!==0;
             driveby.ambientCreationBlocked=()=>!!pedestrians?.ambientCreationBlocked?.()||!!pedestrians?.dontCreateRandomGangMembers?.();
             driveby.gangTurf=turfAt;driveby.gangResident=gang=>pedestrians?.gangResident(gang)??[];driveby.carMissions=scriptCars;driveby.gangHatesPlayer=gang=>!!pedestrians?.gangHatesPlayer(gang);driveby.canSpawn=(point,radius)=>populationOutsideView(render.camera,point,radius);
             driveby.onShot=(from,to,weapon,hit)=>{weapons.npcShot(from,to,weapon,hit);sound.combat('fire',weapon,from,'npc');};
            }).catch(error=>{if(alive)hud.message(`Drive-by pursuit could not load: ${error instanceof Error?error.message:String(error)}`);});
           if(pedestrians){
             // Reinforcements arrive with their car crews; do not synthesize extra nearby foot police.
             pedestrians.footOfficerLimit=()=>0;
             // Street peds only come outside. Door transitions run the separate one-shot interior fill.
             pedestrians.limits=()=>render.lighting.area!==0?{civilians:0,total:0}:scalePedLimits(fewerPedsLimits(fleet?.pedLimits(),cullZones.fewerPeds),(mission?.runtime.game.pedDensityMultiplier??1)*touchPopulation());pedestrians.pedZone=()=>fleet?.pedZone();pedestrians.trains=()=>[...(fleet?.trains??[])].filter(t=>!t.disposed).map(t=>({body:t.body,nativeBody:t.nativeBody,occupied:false,boundRadius:t.boundRadius,train:true}));pedestrians.pedTargets=()=>{const t=fleet?.pedTargets();return t&&scalePedTargets(t,(mission?.runtime.game.pedDensityMultiplier??1)*touchPopulation());};pedestrians.dontCreateRandomCops=()=>!!mission?.runtime.game.population.dontCreateRandomCops;pedestrians.copModel=()=>police?.defaultOfficerModel();pedestrians.cameraKeepsPeds=()=>render.firstPerson==='sniper'||render.firstPerson==='camera'||render.glance!=='none';pedestrians.noCivilians=()=>gangWars?.dontCreateCivilians()??false;pedestrians.gangWarFighting=()=>!!gangWars?.gangWarFightingGoingOn();pedestrians.bikes=()=>fleet?.bikes??[];
             pedestrians.playerVehicle=()=>{
              const ride=playerRide();
              if(!ride||ride.disposed)return undefined;
              const car=isScriptCar(ride)?ride:undefined;
              return {position:ride.body.translation(),alarm:!!car&&car.alarm>0,
               law:car?.lawEnforcer??(isScriptBike(ride)&&ride.modelId===COP_BIKE_MODEL&&ride.ambientRider),wrecked:car?.wrecked??false};
             };
             pedestrians.playerRide=()=>{
              const passenger=playerPassenger?.car;
              const bike=fleet?.occupiedBike??(isScriptBike(passenger)?passenger:undefined);
              if(bike)return {body:bike.body,bike:bike.isBike};
              const other=fleet?.occupiedBoat??fleet?.occupiedPlane??passenger;
              const body=other&&attachedBody(other);
              return body?{body,bike:false}:undefined;
             };
             pedestrians.populationVehicleCenter=()=>{
              const ride=playerRide();
              if(!ride||ride.disposed)return undefined;
              const remote=fleet?.remoteVehicle,body=attachedBody(remote&&!remote.disposed?remote:ride);
              return body?.isValid()?body.translation():undefined;
             };
             pedestrians.playerVehicleSpeed=includeVertical=>{const car=worldCar?.occupied&&!worldCar.disposed?worldCar:fleet?.occupied&&!fleet.occupied.disposed?fleet.occupied:undefined;const body=car?.car.body??pedestrians?.playerRide?.()?.body;if(!body)return 0;const v=body.linvel();return Math.hypot(v.x,v.z,includeVertical?v.y:0)/50;};
             pedestrians.waterLevel=(x,y,z,touching)=>render.lighting.water.levels?.level(x,y,z,touching);pedestrians.visibleArea=()=>render.lighting.area;pedestrians.scriptDecisionMaker=slot=>mission?.decisionMaker(slot);
             pedestrians.scriptDecisionFallback=(slot,event,relationship)=>mission?.scriptDecisionFallback(slot,event,relationship);
             pedestrians.sameScriptGroup=(a,b)=>{const m=mission;if(!m)return false;const ha=m.peds.handleOf(a),hb=m.peds.handleOf(b);if(ha===undefined||hb===undefined)return false;for(const g of m.groups.values())if(g.isMember(ha)&&g.isMember(hb))return true;return false;};if(fleet)fleet.rain=()=>{if(!weatherStarted)return 0;const car=playerRide();
             // CPopCycle::GetCurrentPercOther_Peds: no rain damping on a mission in a Taxi or Cabbie (the fares keep coming).
             if(car&&(car.modelId===420||car.modelId===438)&&mission?.playerOnAMission())return 0;return weather.rain;};if(fleet)fleet.insideHideOutGarage=at=>!!mission?.runtime.game.garages.isPointWithinHideOut([at.x,-at.z,at.y]);if(fleet)fleet.pedCentres=()=>pedestrians?.targets(true).map(t=>t.position)??[];if(fleet){fleet.suppressedModels=()=>mission?.suppressedCarModels()??new Set();fleet.forceRandomCarModel=()=>mission?.runtime.game.forceRandomCarModel??-1;}if(fleet)fleet.scriptZoneInfo=index=>mission?.scriptZoneInfo(index);
            if(fleet)fleet.prepareTrafficDriver=modelId=>pedestrians?.prepareSpecificDrivers(fleet?.modelName(modelId),fleet?.zoneLevel()??0);
            occupants.pickDriver=car=>car.modelId===COP_BIKE_MODEL?COP_BIKER_MODEL:
             pedestrians?.specificDriver(fleet?.modelName(car.modelId),fleet?.zoneLevel()??0)??
             (car.gang===undefined?pedestrians?.rosterDriver(fleet?.vehicleClass(car.modelId)):pedestrians?.gangDriver(car.gang));
             pedestrians.mapAttractorExists=key=>importedScene?.mapAttractorExists(key)??false;
             pedestrians.seatedPedOrigins=function*(){
              for(const seat of weapons.seatedPeds?.()??[]){
               const {car,local}=seat,body=car.car.body;
               if(car.disposed)continue;
               const options=isScriptBike(car)?{bikeLean:car.lean,boundsMinZ:car.assets.collision.bounds.min[2]}:undefined;
               const {position:p}=nativeSeatedPedMatrix(body.translation(),body.rotation(),local,options);
               yield {x:p.x,y:p.z,z:-p.y};
              }
             };
             pedestrians.attractorsNear=(x,y,r,ownerHeight)=>{
              const effects=(ownerHeight===undefined?importedScene?.attractorsNear(x,y,r):
               importedScene?.mapAttractorsNear(x,y,ownerHeight,r))??[],objects=mission?.scriptObjects();
              if(!objects?.length)return effects;
              const adopted=new Map(objects.filter(o=>o.worldPlacement).map(o=>[o.worldPlacement,o]));
              const active=effects.filter(effect=>{
               const object=adopted.get(effect.entityKey);
               if(object?.broken)return false;
               if(object){effect.objectHandle=object.handle;effect.objectOwner=object;effect.enableDisabledAttractors=object.enableDisabledAttractors;}
               return true;
              });
              scriptObjectViews?.appendAttractors(objects,x,y,r,active,ownerHeight);
              return active;
             };
             pedestrians.spawnAttractorsNear=(x,y,r,z)=>{
              const scene=importedScene;
              if(z===undefined)return [];
              const effects=pedestrians?.attractorsNear?.(x,y,r,z)??[];
              if(!effects.length)return [];
              const point={x,y,z},objects=mission?.scriptObjects();
              const placements=function*():Iterable<ObjectSearchPlacement>{
               const adopted=new Set(objects?.flatMap(o=>o.worldPlacement?[o.worldPlacement]:[]));
               for(const placement of scene?.objectSearchPlacements(undefined,{point,radius:r})??[]){
                if(!adopted.has(placement.key))yield placement;
               }
               for(const object of objects??[]){
                yield {key:object.worldPlacement??`script-object:${object.handle}`,kind:'object',position:object.position,
                 bounds:scriptObjectViews?.sectorBounds(object)};
               }
              };
              const owners=populationAttractorOwners(placements(),point,r);
              const grouped=new Map<string,typeof effects>();
              for(const effect of effects){
               const key=effect.entityKey??effect.key,group=grouped.get(key);
               if(group)group.push(effect);else grouped.set(key,[effect]);
              }
              return owners.flatMap(key=>grouped.get(key)??[]);
             };
             pedestrians.busPassengerDoor=car=>{
              const point=carEntry.seatDoorPoint(car,0);
              // The on-foot approach stays outside the bus's shell until the entry pose takes over.
              return point&&car.worldPoint({...point,x:Math.max(point.x,car.assets.collision.bounds.max[0]+.35)});
             };
             pedestrians.busEntryAnchor=(car,multiplier)=>carEntry.seatDoorPoint(car,0,multiplier);
             const loadDoorEntryClips=async (car:ScriptCar,doorHeightAbovePed:number,side:'left'|'right')=>{
              const load=async(slot:number)=>{
               const animation=vehicleAnimation(car.animGroup,slot);
               if(animation&&!carEntry.clips.slot(car.animGroup,slot))await carEntry.clips.block(animation.file);
               const clip=carEntry.clips.slot(car.animGroup,slot);
               return clip&&clip.clip.duration>0?clip:undefined;
              };
              const left=side==='left',alignSlot=rightDoorAlignSlot(doorHeightAbovePed)-(left?1:0);
              const [align,locked,open,getIn,closeInside,pullout]=await Promise.all([
               load(alignSlot),load(left?VEHICLE_ANIM.doorlockedLHS:VEHICLE_ANIM.doorlockedRHS),load(left?VEHICLE_ANIM.openLHS:VEHICLE_ANIM.openRHS),
               load(left?VEHICLE_ANIM.getinLHS:VEHICLE_ANIM.getinRHS),load(left?VEHICLE_ANIM.closedoorLHS:VEHICLE_ANIM.closedoorRHS),
               left?load(VEHICLE_ANIM.pulloutLHS):undefined,
              ]);
              return {align,locked,open,getIn,closeInside,pullout};
             };
             pedestrians.busEntryClips=(car,height)=>loadDoorEntryClips(car,height,'right');
             pedestrians.busPassengerSeat=car=>availablePassengerSeat(car,-1,car.maximumPassengers);
             pedestrians.playerRidesBus=car=>playerPassenger?.car===car;
             pedestrians.scanVehicles=driveScanWorld.vehicles;
             pedestrians.onFleeVehicleThreat=(car,source)=>{
              if(!traffic||!isScriptCar(car)||scriptRiderInSeat(car,'driver'))return;
              const type=pedestrians?.pedModelStats(occupants.driverModel(car))?.pedType;
              traffic.fleeVehicleThreat(car,pedestrians?.driverThreatRelationship(type,source)??RELATIONSHIP.neutral);
             };
             const escapeCarNotReserved=(car:ScriptCar)=>
              !scriptRiderInSeat(car,'driver')&&!police?.units.some(unit=>unit.car===car)&&!emergency?.covers(car)&&!driveby?.covers(car);
             const escapeDriverSeatFree=(car:ScriptCar)=>escapeCarNotReserved(car)&&!!traffic?.canTakeEscapeDriver(car);
             const escapeCanDragDriver=(car:ScriptCar)=>escapeCarNotReserved(car)&&!!traffic?.canDragEscapeDriver(car)&&
              !borrowedTrafficDrivers.get(car)?.cantBeDraggedOut;
             const escapeDoorRequested=new WeakSet<ScriptCar>();
             pedestrians.fleeDriverDoor=(car,ped)=>{
              const ownDrag=ped.escapeBoarding?.car===car&&ped.escapeBoarding.phase==='pullout'&&
               escapeCarNotReserved(car)&&traffic?.escapeDriverDragInProgress(car);
              if(!escapeDriverSeatFree(car)&&!escapeCanDragDriver(car)&&!ownDrag)return;
              if(!escapeDoorRequested.has(car)){
               escapeDoorRequested.add(car);
               void carEntry.clips.load(car.animGroup).catch(error=>{
                if(alive&&!car.disposed)hud.message(`Escape vehicle door could not load: ${String(error)}`);
               });
              }
              const local=carEntry.seatDoorPoint(car,'driver');
              if(local)return car.worldPoint(local);
             };
             pedestrians.fleeDriverEntryAnchor=(car,multiplier)=>carEntry.seatDoorPoint(car,'driver',multiplier);
             pedestrians.fleeDriverEntryClips=(car,height)=>loadDoorEntryClips(car,height,'left');
             pedestrians.fleeDriverEntryClear=(car,ped)=>(escapeDriverSeatFree(car)||escapeCanDragDriver(car))&&carEntry.car!==car&&
              carEntry.room(car,'left',false,collider=>collider.handle!==ped.collider.handle);
             pedestrians.fleeDriverInSeat=car=>!car.driverOut&&!!traffic?.scriptDriverInSeat(car);
             pedestrians.dragFleeDriverVictim=(car,ped)=>{
              const victim=escapeCanDragDriver(car)?traffic?.driverOf(car):undefined;
              if(!victim)return;
              const crowd=pedestrians,atDrag=car.car.body.translation();
              const vehicle={position:()=>car.disposed?atDrag:car.car.body.translation()};
              const jacker={ped,car,position:()=>{
               if(traffic?.escapeDriverInSeat(car)?.id===ped.id)return vehicle.position();
               return crowd?.hasPed(ped)?ped.actor.player.position:undefined;
              }};
              return carEntry.dragAmbientDriver(car,victim,(at,heading,lying)=>{
               spawnTrafficDriverOnFoot(car,at,settled=>pedestrians?.spawnJacked(victim.model,at,heading,undefined,vehicle,
                VEHICLE_ANIM_GROUP_TABLES[car.animGroup.id]?.file==='coach',lying,undefined,victim.vitals,settled,jacker));
              });
             };
             pedestrians.boardFleeDriver=(car,ped)=>{
              if(!escapeDriverSeatFree(car))return false;
              if(!traffic?.takeEscapeDriver(car,pedestrians!.keepEscapeDriver(ped)))return false;
              borrowedTrafficDrivers.delete(car);occupants.setDriverModel(car,ped.modelRef);
              return true;
             };
             pedestrians.pedPlacementSurface=isScriptGround;
             carEntry.crowd=pedestrians;
           }
          }).catch(error=>{if(alive)hud.message(`Vehicle could not load: ${error.message}`);});
          if(import.meta.env.DEV&&directPlay&&navigation)navigation.onFly=modelId=>{
            if(remoteMode())return Promise.reject(new Error('Finish remote control before choosing an aircraft.'));
            // Any vehicle, and any entry or exit under way: the player can only be put in the new aircraft from on foot.
            const riding=fleet?.occupied||fleet?.occupiedPlane||fleet?.occupiedBike||fleet?.occupiedBoat||worldCar?.occupied||playerPassenger||playerAttached||carEntry.phase!==undefined||bikeMount.active;
            if(riding)return Promise.reject(new Error('Leave your current vehicle before choosing another plane.'));
            if(!fleet||!staticWorld||flightTransfer||interiorTransfer||savedTransfer||savedTransferInstalling||installingScene)
              return Promise.reject(new Error('Wait for world loading to finish.'));
            // The airfield replaces the current window: a follow request in flight (the primed start window, say) is dropped.
            stopFollowingTerrain();
            navigation.toggle(false);pause();menuBusy(true);hud.menuMessage('Loading Verdant Meadows and your aircraft…');
            return new Promise<void>((resolve,reject)=>{
              const transfer:NonNullable<typeof flightTransfer>={...allocateTerrainTransfer(),modelId,resolve,reject};flightTransfer=transfer;
              const {x,y}=VERDANT_MEADOWS_DEPARTURE;
              staticWorld!.request(transfer.requestId,{x,y,radius:180,lodRadius:1000,includeCollisionBounds:true});
              transfer.timer=setTimeout(()=>{
                if(flightTransfer!==transfer)return;
                // Given up: the menu is free again and the terrain around the player streams on.
                releaseTerrainTransfer(transfer);flightTransfer=undefined;
                menuBusy(false);hud.menuMessage('Verdant Meadows could not be loaded in time.');
                follower=createTerrainFollower({x:sim.player.position.x,y:-sim.player.position.z,radius:180,lodRadius:1000,includeCollisionBounds:true});
                reject(new Error('Verdant Meadows could not be loaded in time.'));
              },TRANSFER_TIMEOUT_MS);
            });
          };
          follower=createTerrainFollower({x:WORLD_START.spawn.x,y:-WORLD_START.spawn.z,radius:180,lodRadius:1000,includeCollisionBounds:true});
          staticWorld=new StaticWorldProvider(`${import.meta.env.BASE_URL}play/world/`,data=>{
            if(!alive)return;
            if(data.type==='error'&&data.permanentObjectsInterrupted&&permanentObjectPlacements===undefined)permanentObjectPlacements=null;
            const preparation=scriptScenePreparation;
            if(preparation?.request&&data.followId===preparation.request.requestId){
              if(data.type==='error')failScriptScenePreparation(preparation,data.message);
              else if(data.type==='terrain'||data.type==='emptyTerrain'){
                releaseTerrainTransfer(preparation.request);preparation.request=undefined;
                preparation.terrain=data.type==='emptyTerrain'?emptyScriptTerrain():data;
                preparation.ready=true;
              }
              return;
            }
            if(data.type==='collisionRegion'){requestedCollision.accept(data.followId,data);return;}
            if(data.type==='permanentObjects'){
              if(data.sources&&permanentObjectPlacements?.datasetIdentity!==data.datasetIdentity)permanentObjectPlacements=new PermanentObjectPlacements(data.datasetIdentity,data.sources);
              else if(permanentObjectPlacements===undefined)permanentObjectPlacements=null;
              return;
            }
            if(data.type==='effects'){importedScene?.supplyEffects(data.effects);return;}
            if(data.type==='interiorBounds'){scriptInteriorBounds=data.bounds;scriptSceneDirty=true;return;}
            if(data.type==='ready'){
              flightSchoolLayout=data.flightSchool;
              if(Array.isArray(data.pickups)){
                pickups.setPickups(data.pickups);
                scriptPickupIds.clear();scriptPickupRevision=undefined;
              }
              // The bundled start scene carries no 2d effects: fetch its models' lights from the archive.
              if(importedScene)staticWorld?.effects(importedScene.partNames());
              if(Array.isArray(data.tags)){tagManager=new NativeTagManager(data.tags);tagManager.load(progression.tags);}if(Array.isArray(data.setPieces))setPieces=new NativeSetPieces(data.setPieces);
              if(data.entryExits){
                const interiors=data.entryExits.archives.includes('gta_int.img');
                entryExits=new EntryExitManager(data.entryExits.rows,Math.random,area=>area===0||interiors);
                entryExits.applyScript(data.entryExits.script);
                propertyAccess=data.entryExits.properties??[];
                restorePropertyProgress();
              }
              if(Array.isArray(data.savePoints))savePoints=data.savePoints;if(Array.isArray(data.radarBlips))navigation?.setScriptBlips(data.radarBlips);if(data.restartPoints)nativeRestart.load(data.restartPoints);
              // A save point outside the starting region needs its own terrain before the player can stand there.
              const saved=checkpoint&&checkpoint.terrain===undefined?checkpoint.location:undefined;
              const savedSwaps=checkpoint?.buildingSwaps;
              const restoreBuildings=!!savedSwaps?.rows.length&&savedSwaps.datasetIdentity===data.datasetIdentity;
              // So does one inside an interior, wherever it is: the interior streams as its door would load it.
              const savedInside=!!saved?.area&&!!entryExits?.areaAvailable(saved.area);
              if(saved&&!savedTransfer&&!flightTransfer&&(savedInside||!saved.area&&(restoreBuildings||Math.hypot(saved.x-sim.player.position.x,-saved.y-sim.player.position.z)>150))){
                if(restoreBuildings&&savedSwaps)checkpointBuildings=preloadCheckpointBuildings(savedSwaps);
                const transfer:SavedTerrainTransfer={...saved,...allocateTerrainTransfer(),kind:'checkpoint'};
                savedTransfer=transfer;sim.timeMinutes=saved.timeMinutes;if(saved.weekDay)sim.weekDay=saved.weekDay;fleet?.generateEvenIfClose();
                // As a door does: the outside stops following, so none of its windows lands after the interior.
                if(savedInside){stopFollowingTerrain();}
                staticWorld?.request(transfer.requestId,savedInside?{x:saved.x,y:saved.y,radius:100,includeCollisionBounds:true,interior:saved.area}:{x:saved.x,y:saved.y,radius:180,lodRadius:1000,includeCollisionBounds:true});
                transfer.timer=setTimeout(()=>{
                  if(savedTransfer===transfer){releaseTerrainTransfer(transfer);savedTransfer=undefined;failCheckpointWindow();}
                },TRANSFER_TIMEOUT_MS);
              }

              // The bundled start scene has no distant ring: ask for the spawn's full window now rather than at the
              // first 54 m of travel, so the LOD world is up before the player drives off.
              // A save point inside it is restored in place: the clock, and where the player stood and faced.
              else{
                // An interior that cannot stream (no GTA_INT.IMG) keeps the saved clock and leaves the player at the start.
                if(checkpoint&&saved&&!savedTransfer&&!savedTransferInstalling&&!flightTransfer){
                  checkpoint.terrain=!saved.area;
                  restoreSavedLocation(saved,checkpoint.terrain);
                }
                if(follower&&!flightTransfer)follower.primeNext=true;
              }
              if(Array.isArray(data.stuntJumps)){
                stuntJumps=new StuntJumps(data.stuntJumps,{
                  // CTimer::SetTimeScale and TheCamera.TakeControl(vehicle, MODE_FIXED, JUMPCUT).
                  onStart:jump=>{stuntCamera=render.fixedCamera={nativeMode:MODE_FIXED,position:new Vector3(jump.camera[0],jump.camera[2],-jump.camera[1]),target:()=>{const t=(fleet?.occupied?.car.body??(worldCar?.occupied?worldCar.car.body:undefined)??fleet?.occupiedBike?.body)?.translation()??sim.player.position;return new Vector3(t.x,t.y,t.z);}};},
                  onFound:()=>{mission?.runtime.game.stats.increment(144,1);},onDone:()=>{mission?.runtime.game.stats.increment(145,1);},
                  // RestoreWithJumpCut only hands back the camera the jump took, not a script's that came since.
                  onEnd:()=>{if(render.fixedCamera===stuntCamera)render.fixedCamera=undefined;stuntCamera=undefined;},
                  onReward:(_jump,reward,all)=>{
                    sim.money+=reward;sound.frontend(AE_FRONTEND.partMissionComplete);
                    // USJ_ALL goes to the help box; the bonus title shows for 5 s either way, the reward line beneath it.
                    if(all)hud.help(gxtHudText(gxtText('USJ_ALL','ALL UNIQUE STUNTS COMPLETED!')));
                    // AddBigMessageQ(USJ, 5000, STYLE_MIDDLE_SMALLER_HIGHER), then AddBigMessageWithNumber(REWARD, 6000,
                    // STYLE_WHITE_MIDDLE_SMALLER, reward). Without the script's messages, the middle message stands in.
                    const messages=mission?.runtime.game.messages;
                    if(messages){messages.addBigMessage2('USJ',5000,4,false,gameTimeMs);messages.addBigMessage2('REWARD',6000,5,true,gameTimeMs,undefined,[reward,-1,-1,-1,-1,-1]);}
                    else hud.bigMessage(gxtHudText(gxtText('USJ','UNIQUE STUNT BONUS!')),gxtHudText(insertNumbers(gxtText('REWARD','REWARD $~1~'),reward)),5000,6000,true);
                    progression.save();
                  },
                });
                for(const id of progression.stuntJumpsFound)stuntJumps.found.add(id);
                for(const id of progression.stuntJumpsDone)stuntJumps.done.add(id);
                progression.stuntJumpsFound=stuntJumps.found;progression.stuntJumpsDone=stuntJumps.done;
              }
              // The objects a script makes are drawn from the runtime's own records; the IDE associations say
              // which dff and txd each model id stands for.
              if(Array.isArray(data.ideRecords)&&!scriptObjectViews){
               scriptObjectViews=new ScriptObjectViews(render.scene,new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href,data.ideRecords,sim.world);
               scriptObjectViews.onDoorMovement=position=>sound.nativeEngine?.reportDoorMovement(position);
               scriptObjectViews.worldModel=name=>residentModels.get(name);
               scriptObjectViews.poolTable=()=>mission?.runtime.game.objects.poolTable;
               scriptObjectViews.onPoolCushion=position=>sound.missionAudioEvent(1016,{position});
               scriptObjectViews.visibleArea=()=>render.lighting.area;
               scriptObjectViews.cameraPosition=()=>render.camera.position;
               scriptObjectViews.collisionLoaded=(x,z)=>sim.collisionLoaded?.(x,z)??true;
               // CObjectData's physics for a script object CPhysical moves, as an uprooted prop takes them.
               scriptObjectViews.physicsOf=model=>{const values=objectDefValues(model);if(!values)return undefined;const air=values.airResistance??.99;return {turnMass:values.turnMass,elasticity:values.elasticity??0,damping:air>.1&&air<1?-50*Math.log(air):0};};
               scriptObjectViews.animation=(block,name)=>pedestrians?.scriptAnimation(block,name)??Promise.resolve(undefined);
               // The cutscenes' player. csplay is CJ in the clothes the browser dresses him in, blended by his fat and muscle,
               // on csplay's 61-bone skeleton with his cs_head and cs_hands (CClothes::RebuildCutscenePlayer), so the clips'
               // face and thumbs move him; without those files, the gameplay body, the face's tracks left alone.
               const worldBase=new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href;
               // Cache the current body blend, tank colour and haircut across cutscenes.
               let cutsceneBody:{key:string;built:Promise<{model:import('./assets/dff').DffModel;textures:import('./assets/modelTextures').ModelTexture[]}|undefined>}|undefined;
               cutscenes??=new CutscenePlayer(render.scene,worldBase,new URL(`${import.meta.env.BASE_URL}play/`,location.href).href,()=>{
                const body=playerBody;if(!body)return Promise.resolve(undefined);
                const {key}=body.requested;
                if(cutsceneBody?.key!==key){const built=buildCutsceneBody(body);cutsceneBody={key,built};built.catch(()=>{if(cutsceneBody?.built===built)cutsceneBody=undefined;});}
                return cutsceneBody.built;});
               async function buildCutsceneBody(body:NonNullable<typeof playerBody>){
                const {ratios,hair,tank}=body.requested;
                const {readPlayerFiles}=await import('./assets/readPlayerFiles');
                try{
                 const [{openStaticWorld},{readImgEntry}]=await Promise.all([import('./assets/staticWorldArchive'),import('./assets/img')]);
                 const world=await openStaticWorld(worldBase),entry=world.entry('csplay.dff');
                 const parts=['cs_head.dff','cs_hands.dff'].map(name=>world.manifest.resources.find(r=>r.path===`player/${name}`));
                 if(entry&&parts.every(r=>!!r)){
                  const files=[new File([await readImgEntry(world.file,entry)],'csplay.dff'),...await Promise.all(parts.map(async r=>new File([await world.resource(r!)],r!.path.slice('player/'.length))))];
                  const built=await readPlayerFiles([...body.files,...files],ratios,'classic',true,tank);return hair?stylePlayerHair(built,hair):built;}
                }catch(error){console.warn(`The cutscene player's body: ${String(error)}`);}
                const built=await readPlayerFiles(body.files,ratios,'classic',false,tank);
                return hair?stylePlayerHair(built,hair):built;}
               // LoadCutSceneFile: the offset's scene (CStreaming::LoadScene) and the extra colour (StartExtraColour, or
               // StopExtraColour for a cutscene that names none).
               cutscenes.onTrack=track=>mission?.runtime.game.cutsceneTrack.preloadCutsceneTrack(track);
               cutscenes.onDefinition=d=>{
                if(d.extraColour!==undefined)localLighting.startExtraColour(d.extraColour,false);else localLighting.stopExtraColour(false);
                if(d.hasSceneOffset){leaveVehicleForCutscene();requestCutsceneScene(d.offset);}
               };
               // The .cut's effects through the world's particle manager (FxManager_c::CreateFxSystem with the bone's
               // matrix as parent, ignoring the bounding checks as LoadCutsceneData_loading asks).
               type Fx=import('./simulation/fx/NativeFx').NativeFxSystem;
               cutscenes.effects={create:(name,local,parent)=>worldFx.manager?.create(name,local,parent,true),setParent:(fx,m)=>(fx as Fx).setMatrix(m),
                play:fx=>(fx as Fx).play(),stop:fx=>(fx as Fx).stop(),kill:fx=>(fx as Fx).kill()};
               // HideRequestedObjects: the objects of the model within 1.5 across of the point are not drawn (their
               // collision stays, as SetIsVisible leaves it) until the cutscene is cleared. CWorld::FindObjectsOfTypeInRange
               // finds the script's objects as well as the map's: a mission's own prop (Zero's wardrobe, Caligula's
               // suite door) is the one its cutscene swaps for the cast's copy.
               cutscenes.hideObjects=removals=>{
                const scene=importedScene,hidden:string[]=[],objects:import('./engine/ScmObjects').ScmObject[]=[];
                for(const r of removals){
                 const model=r.model.toLowerCase();
                 for(const p of scene?.modelPlacementsNear(new Set([model]),r.x,r.y,1.5)??[])if(scene!.setModelPlacementHidden(p.key,true))hidden.push(p.key);
                 for(const o of mission?.scriptObjects()??[]){
                  if(o.worldPlacement||!o.visible)continue;
                  const name=typeof o.model==='string'?o.model.toLowerCase():byId.get(o.model)?.model.toLowerCase();
                  if(name===model&&(o.position.x-r.x)**2+(o.position.y-r.y)**2<=1.5*1.5){o.visible=false;objects.push(o);}
                 }
                }
                cutsceneHiddenObjects=hidden.length+objects.length;
                return ()=>{cutsceneHiddenObjects=0;for(const o of objects)o.visible=true;if(importedScene===scene)for(const key of hidden)scene!.setModelPlacementHidden(key,false);};};
               cutscenes.textureDictionary=model=>scriptObjectViews?.textureDictionary(model);
               const byId=new Map<number,import('./assets/ide').IdeAssociation>(),byName=new Map<string,import('./assets/ide').IdeAssociation>();
               const doors=new Set<string>();
               for(const record of data.ideRecords as import('./assets/ide').IdeAssociation[]){
                if(!byId.has(record.id))byId.set(record.id,record);
                const name=record.model.toLowerCase();if(!byName.has(name))byName.set(name,record);
                if((record.flags??0)&0x800)doors.add(name);
               }
               garageDoorModels=doors;
               scriptPickupModels={byId,byName};
              }
              worldGenerators=data.carGenerators;if(Array.isArray(data.occluders))occlusion.setOccluders(data.occluders);worldZones=data.worldZones;fleet?.setGenerators(worldGenerators);if(worldZones){fleet?.setZones(worldZones);if(police)police.zones=worldZones;}
              // CGame::Initialise starts MAIN.SCM once the world is there. The script runs a frame at a time
              // and stops at the first command this runtime has not ported, which its snapshot reports.
              if(worldZones&&data.script&&!mission&&!missionStarting&&!storyStartupMessage&&!checkpoint?.scriptsUnavailable){
               const zones=worldZones;
               missionStarting = true;
               void import('./simulation/ScmMission').then(({ScmMission})=>{
                if (!alive) return;
                mission=new ScmMission(new Uint8Array(data.script),zones,{
                  frontendAudioEvent:event=>sound.frontend(event),
                  retuneRadio:station=>{sound.nativeEngine?.retuneRadio(station);},
                  radioListenTimes:()=>sound.nativeEngine?.radioTracks.listenTimes,
                  radioStationId:()=>sound.nativeEngine?.radioId??13,
                  defaultDecisionMaker:index=>pedestrians?.defaultDecisionMaker(index),
                  decisionMakerFile:name=>pedestrians?.decisionMakerFile(name),
                  // CCamera::IsSphereVisible: the sphere against the camera's frustum.
                  isSphereVisible:(point,radius)=>{const c=render.camera;c.updateMatrixWorld();return new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)).intersectsSphere(new Sphere(new Vector3(point.x,point.z,-point.y),Math.max(0,radius)));},
                 // TheCamera's one fade: DO_FADE shares it with the game logic, the entry exits and the restarts.
                 cameraFade,
                 startExtraColour:(colour,fade)=>localLighting.startExtraColour(colour,fade),stopExtraColour:fade=>localLighting.stopExtraColour(fade),
                 // The browser has already placed the player by the time the script runs, from its own start,
                 // a restart point or a save, so the script's creation point is recorded rather than applied.
                 playerCreatedAt:()=>{},
                 explodeRemoteVehicle:vehicle=>{
                  const v=vehicle as import('./simulation/WorldCar').WorldCar|import('./simulation/WorldPlane').WorldPlane;
                  if(isScriptCar(v)){v.explosionByPlayer=true;v.blowUp();}
                  else if(v.damage(v.health))weapons.vehicleExplosion(v.body.translation(),'aircraft',()=>v.disposed?undefined:{...v.body.translation()});
                 },
                 groundRemoteVehicle:(vehicle,from)=>{
                  const v=vehicle as import('./simulation/WorldCar').WorldCar|import('./simulation/WorldPlane').WorldPlane;
                  if(isScriptCar(v))v.waitForCollision(true,true,from);else v.waitForRemoteGround(from);
                 },
                 controlRemoteVehicle:vehicle=>{
                  const v=vehicle as import('./simulation/WorldCar').WorldCar|import('./simulation/WorldPlane').WorldPlane|undefined;
                  if(v&&!isScriptCar(v)&&!fleet?.planes.has(v))return;
                  const returningToPlayer=!v&&!!fleet?.remoteVehicle&&!remoteMode();
                  fleet?.setRemoteVehicle(v);
                  sim.cameraExcludedBody=v?(isScriptCar(v)?v.car.body:v.body):fleet?.occupied?.car.body??fleet?.occupiedPlane?.body;
                  // Restore the player's collision window before the first on-foot physics step.
                  if(returningToPlayer)requestFollowingTerrain();
                 },
                 // The browser places the player itself — from its own start, a restart point or a save — and
                 // his facing is part of that placement, so the heading the script sets him is recorded and
                 // not applied. Turning him from the script would fight the placement rather than add to it:
                 // the opening's own call is the new game's facing, and honouring it moved the spawn.
                 // CPed::SetHeading on foot: m_fCurrentRotation and m_fAimingRotation both, so he stays facing it.
                 // CPlaceable::SetHeading's SetRotateZOnly drops SET_CHAR_ROTATION's tilt.
                 setPlayerHeading:degrees=>{sim.player.heading=scriptYaw(degrees);sim.player.tilt=undefined;},
                 // SetOrientation turns the matrix only; the browser keeps one heading, which the matrix's is drawn from.
                 setPlayerRotation:(x,y,z)=>{sim.player.heading=scriptYaw(z);sim.player.tilt=scriptTilt(x,y);},
                 // CCamera::SetCameraDirectlyBehindForFollowPed_CamOnAString.
                 setCameraBehindPlayer:()=>{render.camDirectlyBehind=sim.player.heading;},
                 // The follow camera sits at the target plus (cos β cos α, sin β cos α, −sin α) native, the renderer's at
                 // (sin yaw cos pitch, −cos yaw cos pitch, sin pitch): yaw = β + π/2, pitch = −α.
                 setActiveCameraAngles:(vertical,horizontal)=>{render.yaw=horizontal+Math.PI/2;render.pitch=-vertical;},
                 loadScene:loadScriptScene,
                 requestCollision:requestScriptCollision,
                 setLaRiots:active=>{laRiots=active;},
                 // CPopulation::AddPed through the street population the browser already runs. The script's
                 // coordinates are native and the browser's are the renderer's; its heading is degrees clockwise
                 // from north, held here as the yaw the player controller uses.
                 // CPopulation::ChooseCivilianOccupationForVehicle picks the model a car's own driver would
                 // have had, which is the one the browser's occupant renderer already assigns that car.
                 spawnScriptRandomPedInCar:async(car,seat)=>{
                  const target=car as ScriptCar|undefined;
                  if(!target||target.disposed)return undefined;
                  const crowd=pedestrians;
                  const passengerModel=()=>{
                   const inside=new Set<string>();
                   const add=(ref:number|string|undefined)=>{
                    const name=ref===undefined?undefined:crowd?.modelNameForRef(ref);
                    if(name)inside.add(name.toLowerCase());
                   };
                   for(const rider of scriptRiders)
                    if(rider.car===target&&!rider.gone&&!rider.offset&&!rider.exitingSeat)add(rider.model);
                   for(const pending of pendingRandomPassengers)if(pending.car===target)add(pending.model);
                   if(isScriptCar(target)){
                    if(!scriptRiderInSeat(target,'driver')&&traffic?.scriptDriverInSeat(target))add(occupants.driverModel(target));
                    for(const {rider} of carEntry.passengerTargets(target.car.body.handle))add(rider.modelRef);
                   }
                   if(isScriptBike(car)&&car.ambientRider)add(occupants.driverModel(car));
                   return crowd?.rosterDriver(fleet?.vehicleClass(target.modelId),inside)??'male01';
                  };
                  const special=specialVehicleOccupant(target.modelId,{
                   cityCop:()=>police?.defaultOfficerModel(),
                   emergency:kind=>emergency?.defaultOccupantModel(kind),
                   trainCivilian:()=>crowd?.trainCivilian(),
                  });
                  const pending=seat==='driver'?undefined:{car:target,model:special??passengerModel()};
                  if(pending)pendingRandomPassengers.add(pending);
                  const model=pending?.model??special??occupants.driverModel(target);
                  const release=pending&&crowd?.holdVehiclePedInCensus({modelRef:model,pedType:crowd.pedModelStats(model)?.pedType});
                  try{
                   const stats=await crowd?.scriptPedModelStats(model);
                   if(target.disposed)return undefined;
                   if(seat==='driver'&&isScriptCar(target)&&!target.driverLeaving)target.driverOut=false;
                   const rider:ScriptRider={rider:true,model,defendMult:stats?.defend??1,pedType:stats?.pedType,car:target,seat,
                    health:100,heading:target.heading(),accuracy:60,invulnerable:false,gone:false};
                   scriptRiders.add(rider);
                   return rider;
                  }finally{
                   if(pending)pendingRandomPassengers.delete(pending);
                   release?.();
                  }
                 },
                 spawnScriptPedOnCar:async(pedType,id,car,offset,turret)=>{
                  const model=await pedestrians?.scriptPedModel(id)??id,defendMult=(await pedestrians?.scriptPedModelStats(model))?.defend??1;
                  const target=car as ScriptCar|undefined;
                  if(!target||target.disposed)return undefined;
                  // CPed::PositionAttachedPed (unreversed in gta-reversed; iOS 0x10032c59c): the ped stands at the offset in
                  // the entity's frame, tilting with it, facing the entity's heading turned by the turret position (0
                  // ahead, 1 left +π/2, 2 behind +π, 3 right −π/2) and held there by a heading limit of 0. It plays
                  // CTaskSimpleStandStill's idle_stance, the stand-still task every ped is made with (AttachPedToEntity
                  // 0x10032c398 gives no task or clip).
                  const headingChange=await pedestrians?.scriptPedModelHeadingRate(model)??7.5;
                  const rider:ScriptRider={rider:true,model,defendMult,car:target,seat:0,offset:{...offset},attachmentId:++nextScriptAttachmentId,headingChange,health:100,pedType:NATIVE_PED_TYPES[pedType],
                   heading:target.heading(),accuracy:60,invulnerable:false,gone:false,...(turret!==undefined?{stand:true,facing:turret*Math.PI/2}:{})};
                  scriptRiders.add(rider);
                  return rider;
                 },
                 spawnScriptPedInCar:async(pedType,id,car,seat)=>{
                  const model=await pedestrians?.scriptPedModel(id)??id,stats=await pedestrians?.scriptPedModelStats(model);
                  const target=car as ScriptCar|undefined;
                  if(!target||target.disposed)return undefined;
                  if(seat==='driver'&&isScriptCar(target)&&!target.driverLeaving)target.driverOut=false;
                  const rider:ScriptRider={rider:true,model,defendMult:stats?.defend??1,modelDecisionMaker:stats?.decisionMaker,car:target,seat,health:100,heading:target.heading(),
                   accuracy:60,invulnerable:false,gone:false,pedType:NATIVE_PED_TYPES[pedType]};
                  scriptRiders.add(rider);
                  return rider;
                 },
                 spawnScriptPed:async(pedType,id,position,leaving)=>{
                  // CWorld::PutToGroundIfTooLow: a z at or below the map's low limit is the ground there, or
                  // FindGroundZForCoord's 20 where none is streamed in; the ped is then set down when it arrives.
                  const low=position.z<=-100;let y=position.z;
                  if(low){const hit=sim.world.castRay(new RAPIER.Ray({x:position.x,y:1000,z:-position.y},{x:0,y:-1,z:0}),2000,true,RAPIER.QueryFilterFlags.ONLY_FIXED);y=hit?1000-hit.timeOfImpact:20;}
                  const crowd=pedestrians;if(!crowd)return undefined;
                  const rider=asRider(leaving);
                  const type=rider&&(rider.pedType??crowd.pedModelStats(rider.model)?.pedType);
                  const release=rider?crowd.holdVehiclePedInCensus({pedType:type,modelRef:rider.model}):undefined;
                  try{
                   const ped=await crowd.spawnScripted(await crowd.scriptPedModel(rider?.model??id),{x:position.x,y,z:-position.y},scriptYaw(0),low,nativePedType(type)??pedType,release);
                   const car=rider&&!rider.offset?rider.car:undefined;
                   if(ped&&(isScriptCar(car)||isScriptBike(car)))ped.lastVehicle=car;
                   return ped;
                  }
                  finally{release?.();}
                 },
                 // A ped riding in a car goes where the car goes, so nothing a script says about where it
                 // stands, how it walks or what it looks at reaches it; onFoot answers nothing for one, and
                 // each of those falls away rather than being applied to a ped that is not there.
                 placeScriptPed:(ped,position)=>{
                  const target=onFoot(ped);if(!target)return;
                  pedestrians?.placeScriptedPed(target,{...position,y:position.z,z:-position.y});
                 },
                 setScriptPedHeading:(ped,degrees)=>{const p=onFoot(ped);if(p){p.actor.player.heading=scriptYaw(degrees);p.actor.player.tilt=undefined;}else{const r=asRider(ped);if(r){r.heading=scriptYaw(degrees);if(r.offset)r.facing=r.heading-r.car.heading();}}},
                 setScriptPedRotation:(ped,x,y,z)=>{const p=onFoot(ped);if(p){p.actor.player.heading=scriptYaw(z);p.actor.player.tilt=scriptTilt(x,y);}},
                 scriptPedPosition:ped=>{const r=asRider(ped);if(r){const body=r.car.car.body,q=body.translation();if(r.offset){const rot=body.rotation(),p=new Vector3(r.offset.x,r.offset.z,-r.offset.y).applyQuaternion(new Quaternion(rot.x,rot.y,rot.z,rot.w)).add(q as Vector3);return {x:p.x,y:-p.z,z:p.y};}return {x:q.x,y:-q.z,z:q.y};}const q=onFoot(ped)!.actor.player.position;return {x:q.x,y:-q.z,z:q.y+PED_ORIGIN_HEIGHT};},
                 scriptPedHeading:ped=>{const r=asRider(ped);const yaw=r?r.car.heading()+(r.offset?r.facing??0:0):onFoot(ped)!.actor.player.heading;const degrees=(yaw-Math.PI)*180/Math.PI;return ((degrees%360)+360)%360;},
                 scriptPedMatrix:ped=>{const r=asRider(ped);return r&&!r.offset?seatedPedMatrix(r.car,r.seat):undefined;},
                 scriptPedHeadingRate:ped=>asRider(ped)?.headingChange??onFoot(ped)?.headingChange??7.5,
                 scriptPedHealth:ped=>asRider(ped)?.health??onFoot(ped)?.health??0,
                 scriptPedArmour:ped=>{const p=asRider(ped)??onFoot(ped);return p?p.armour??0:undefined;},
                 setScriptPedArmour:(ped,armour)=>{const p=asRider(ped)??onFoot(ped);if(p)p.armour=armour;},
                 setScriptPedHealth:(ped,health)=>{const r=asRider(ped);if(r){if(health<=0)scriptRiderDeath(r,gameTimeMs,(file,name)=>pedestrians?.scriptAnimation(file,name)??Promise.resolve(undefined));else r.health=health;}else{const p=onFoot(ped);if(p){if(health<=0)pedestrians?.restoreDeadScriptPed(p);else p.health=health;}}},
                 killScriptPed:(ped,drowning)=>{
                  const rider=asRider(ped);
                  if(!rider){const p=onFoot(ped);if(p)pedestrians?.restoreDeadScriptPed(p);return;}
                  scriptRiderDeath(rider,gameTimeMs,(file,name)=>pedestrians?.scriptAnimation(file,name)??Promise.resolve(undefined));
                  if(drowning){rider.drowned=true;rider.lastWeaponDamage=WEAPON.drowning;prepareScriptRiderDeath(rider);}
                 },
                 setScriptPedAccuracy:(ped,accuracy)=>{const r=asRider(ped);if(r)r.accuracy=accuracy;else{const p=onFoot(ped);if(p)p.gunAccuracy=accuracy;}},
                 setScriptPedShootingRate:(ped,rate)=>{const p=onFoot(ped);if(p)p.shootingRate=rate;},
                 setScriptPedInvulnerable:(ped,enabled)=>{const r=asRider(ped);if(r)r.invulnerable=enabled;else{const p=onFoot(ped);if(p)p.onlyDamagedByPlayer=enabled;}},
                 setScriptPedProofs:(ped,proofs)=>{const p=onFoot(ped)??asRider(ped);if(p)p.proofs={...proofs};},
                 scriptPedAlive:ped=>{const r=asRider(ped);if(r)return !r.gone&&!r.car.disposed&&(!r.populationSeat||r.populationSeat.exists()||carEntry.isAnimatingPopulationExit(r.populationSeat));return !!pedestrians?.holdsScripted(ped as Pedestrian);},
                 removeScriptPed:ped=>{
                  const r=asRider(ped);if(!r){pedestrians?.removeScripted(ped as Pedestrian);return;}
                  r.gone=true;scriptRiders.delete(r);
                  if(r.populationSeat)r.populationSeat.remove();
                  if(borrowedTrafficDrivers.get(r.car)===r){borrowedTrafficDrivers.delete(r.car);traffic?.removeScriptDriver(r.car);}
                 },
                 releaseScriptPed:(ped,keepTask)=>{const p=onFoot(ped);if(p)pedestrians?.releaseScripted(p,keepTask);},
                 // Native axes, units a second: the car's own when the ped rides, its last step's travel on foot.
                 setScriptPedVelocity:(ped,v)=>{
                  // A seated ped is carried by the vehicle. A ped velocity is never a vehicle command.
                  const p=onFoot(ped);if(p)pedestrians?.setScriptVelocity(p,{x:v.x*50,y:v.z*50,z:-v.y*50});
                 },
                 scriptPedVelocity:ped=>{const r=asRider(ped),v=r?r.car.car.body.linvel():(()=>{const p=onFoot(ped);return p&&pedestrians?pedestrians.velocityOf(p):{x:0,y:0,z:0};})();return {x:v.x,y:-v.z,z:v.y};},
                 scriptPedSpeed:ped=>{const r=asRider(ped);if(r)return scriptVehicleSpeed(r.car);return onFoot(ped)?.actor.player.speed??0;},
                 scriptPedStanding:ped=>{const r=asRider(ped);if(r&&!r.offset)return scriptVehicleStopped(r.car);const p=onFoot(ped);return p?!!pedestrians?.standingStill(p):false;},
                 scriptPedSubmerged:ped=>{const p=onFoot(ped);return p?!!pedestrians?.submerged(p):false;},
                 scriptPedOnScreen:ped=>{
                  const rider=asRider(ped);
                  if(rider){
                   const origin=riderPedOrigin(rider);
                   return origin?pedOriginOnScreen({x:origin.x,y:origin.z,z:-origin.y}):!rider.car.disposed&&pedOriginOnScreen(rider.car.car.body.translation());
                  }
                  const feet=onFoot(ped)?.actor.player.position;
                  return !!feet&&pedOriginOnScreen({x:feet.x,y:feet.y+PED_ORIGIN_HEIGHT,z:feet.z});
                 },
                 setScriptPedVisible:(ped,visible)=>{const p=onFoot(ped);if(p)p.hidden=!visible;},
                 giveScriptPedOrder:(ped,order)=>{
                  const p=onFoot(ped);if(p){pedestrians?.giveOrder(p,order);return;}
                  const r=asRider(ped);if(!r)return;
                  if(order.kind==='die')scriptRiderDeath(r,gameTimeMs,(file,name)=>pedestrians?.scriptAnimation(file,name)??Promise.resolve(undefined),order.name,order.file);
                  if(order.kind==='threatScanner')r.threatScanner={onFoot:order.onFoot,inCar:order.inCar,duringScriptTask:order.duringScriptTask};
                 },
                 giveScriptPedSequence:(ped,orders,repeat,start)=>{const p=onFoot(ped);if(p)pedestrians?.giveSequence(p,orders,repeat,true,start);},
                 clearScriptPedTasks:ped=>{const p=onFoot(ped);if(p)pedestrians?.clearTasks(p);},
                 // A ped in a car holds no on-foot order the browser tracks, so its record is left as it is.
                 // A ped riding in a car runs none of the tasks the browser carries out on foot.
                 // A ped riding in a car holds a task only while it drives the car on a CCarAI mission.
                 scriptPedHighestEvent:ped=>onFoot(ped)?.highestEvent,
                 clearScriptPedEvents:()=>{pedestrians?.clearMissionEvents();},
                 scriptPedHasOrder:ped=>{const p=onFoot(ped);if(p)return pedestrians?.hasScriptTask(p)??false;const r=asRider(ped);return !!r&&r.seat==='driver'&&scriptCars.carTaskRunning(r.car);},
                 scriptPedDriverVehicle:ped=>{
                  const p=onFoot(ped);if(!p?.vehicleScanner)return;
                  const from=p.actor.player.position;
                  // CTaskComplexEnterAnyCarAsDriver compares live positions,
                  // since the vehicles may have moved since the last scan.
                  // Use free seats only. The boarding task cannot evict a driver.
                  const entity=p.vehicleScanner.closest({x:from.x,y:from.y+PED_ORIGIN_HEIGHT,z:from.z},car=>{
                   if(!isScriptDrivable(car)||car.disposed||car.wrecked||car.occupied||!car.car.body.isEnabled())return;
                   if(isScriptCar(car)?car.locked||car.driverLeaving||scriptVehicleDriverSeated(car):car.ambientRider)return;
                   const handle=mission?.vehicles.handleOf(car);
                   if(handle!==undefined&&mission?.peds.seatTaken(handle,'driver'))return;
                   return car.car.body.translation();
                  });
                  return entity&&{entity,model:entity.modelId};
                 },
                 scriptPedArrested:ped=>!!(asRider(ped)??onFoot(ped))?.arrested,
                 // CWorld::ClearExcitingStuffFromArea: the deletable peds and cars in the radius go, and the
                 // fires in it are put out, which is CFireManager::ExtinguishPoint and the car-fire pass.
                 // CPlayerInfo::m_nPlayerState: KillPlayer and ArrestPlayer set it with the game logic's WASTED and
                 // BUSTED, and ResetForResurrectionAndFadeOut puts both back to playing.
                 playerState:()=>gameLogic.state===GAMELOGIC_STATE_WASTED?'dead':gameLogic.state===GAMELOGIC_STATE_BUSTED?'arrested':'playing',
                 // Native axes, as the fire pool keeps them.
                 extinguishFiresAtPoint:(point,radius)=>weapons.fires.extinguishPoint({x:point.x,y:point.y,z:point.z},radius),
                 clearArea:(point,radius,flag)=>clearExcitingStuff({x:point.x,y:point.z,z:-point.y},radius,flag),
                 giveScriptPedWeapon:(ped,weaponType,ammo)=>{
                  const rider=asRider(ped);
                  if(rider){
                   const held:NonNullable<ScriptRider['weapon']>={type:weaponType,ammo};
                   rider.weapon=held;
                   if(scriptRiderWeaponInfo(rider)?.fire==='instant')void pedestrians?.loadHeldWeapon(weaponType)?.then(({asset})=>{held.asset=asset;},
                    error=>console.warn(`Script rider weapon model ${weaponType} unavailable.`,error));
                  }else{const p=onFoot(ped);if(p)pedestrians?.giveWeapon(p,weaponType,ammo);}
                 },
                 // CPed::ClearWeapon/ClearWeapons: the goggles come off with their weapon (RemoveGogglesModel).
                 clearPedWeapon:(ped,weaponType)=>{
                  if(ped!==undefined){
                   const rider=asRider(ped),p=onFoot(ped);
                   if(rider?.weapon?.type===weaponType)rider.weapon=undefined;
                   if(p)pedestrians?.clearWeapon(p,weaponType);
                   return;
                  }
                  const before=weapons.inventory.selected;if(!weapons.inventory.clearWeapon(weaponType))return;
                  if((weaponType===44||weaponType===45)&&weapons.vision){weapons.vision=null;weapons.goggles=undefined;}
                  if(weapons.inventory.selected!==before)void weaponView.equip(weapons.inventory.selected);},
                 clearPedWeapons:ped=>{
                  if(ped!==undefined){
                   const rider=asRider(ped),p=onFoot(ped),held=p?.weapon?.info.type??p?.weaponType;
                   if(rider)rider.weapon=undefined;
                   if(p&&held!==undefined)pedestrians?.clearWeapon(p,held);
                   return;
                  }
                  const thread = mission?.runtime.currentThread;
                  const keepLoadout = openingLoadoutRestored && thread && thread.base > 0 && thread.name === 'INTRO';
                  openingLoadoutRestored = false;
                  if (keepLoadout) return;
                  weapons.inventory.strip();weapons.vision=null;weapons.goggles=undefined;void weaponView.equip(0);
                 },
                 scriptPedWeapon:ped=>{
                  const rider=asRider(ped);if(rider)return rider.weapon;
                  const held=onFoot(ped);
                  return held?.weaponType===undefined?undefined:{type:held.weaponType,ammo:held.totalAmmo??0};
                 },
                 setScriptPedAmmo:(ped,ammo)=>{const r=asRider(ped),p=onFoot(ped);if(r?.weapon)r.weapon.ammo=ammo;if(p)p.totalAmmo=ammo;},
                 setScriptPedFrozen:(ped,frozen)=>{const p=onFoot(ped);if(p)p.frozen=frozen;},
                 setScriptPedWantedByPolice:(ped,wanted)=>{const p=onFoot(ped)??asRider(ped);if(p)p.wantedByPolice=wanted;},
                 setScriptPedIgnoredCollision:(ped,target)=>{
                  const p=onFoot(ped);if(!p)return;if(!target){p.ignoredColliders=undefined;return;}
                  const handles=new Set<number>();
                  if('object' in target){const body=scriptObjectViews?.bodyOf(target.object);if(body)for(let i=0;i<body.numColliders();i++)handles.add(body.collider(i).handle);}
                  else for(const [handle,source] of importedScene?.sources??[])if(source.placement&&placementKey(source.modelName,source.placement.position)===target.world)handles.add(handle);
                  p.ignoredColliders=handles;
                 },
                 scriptPedWaitForCollision:ped=>{const p=onFoot(ped);if(p)pedestrians?.waitForCollision(p);},
                 scriptPedWaitingForCollision:ped=>!!onFoot(ped)?.collisionWait,
                 // A ped without collision leaves the query pipeline: nothing touches it and no line of sight meets
                 // it. Its own movement query still finds the ground.
                 setScriptPedCollision:(ped,uses)=>{onFoot(ped)?.collider.setEnabled(uses);},
                 givePlayerOrders:(orders,repeat,sequence,start)=>playerTasks.giveSequence(orders,repeat,playerTaskBody(),sequence,start),
                 playerSequenceProgress:()=>playerTasks.progress,
                 scriptPedSequenceProgress:ped=>{const p=onFoot(ped);return p&&pedestrians?pedestrians.sequenceProgress(p):-1;},
                 clearPlayerTasks:(immediately,scriptName)=>{
                  if(immediately)abortPlayerAttack();
                  // CASINO9's two exit paths converge on the task flush before the Shamal attachment.
                  // A skip can reach it before PLANE_EXIT starts, while the scripted Dodo is still frozen.
                  const plane=fleet?.occupiedPlane;
                  if(immediately&&plane?.frozen&&plane.modelId===593&&scriptName?.toLowerCase()==='casino9'){
                   plane.finishExit({...sim.player.position});sim.player.grounded=false;
                  }
                  playerTasks.clear(playerTaskBody());
                 },
                 playerHasScriptTask:()=>playerTasks.active,
                 setPlayerCollision:uses=>{sim.setPlayerUsesCollision(uses);},
                 scriptPedInAir:ped=>!!onFoot(ped)?.air,
                 scriptPedArea:ped=>onFoot(ped)?.areaCode,
                 setScriptPedSkill:(ped,skill)=>{const p=onFoot(ped);if(p)pedestrians?.setWeaponSkill(p,skill);},
                 // CAutoPilot's fields; a car mission under way reads the cruise speed and style as it drives.
                 setScriptVehicleAutopilot:(car,field,value)=>{((car as ScriptCar).autopilotFields??={})[field]=value;
                  if(isScriptDrivable(car)&&(field==='cruiseSpeed'||field==='drivingStyle'))scriptCars.setAutopilotField(car,field==='cruiseSpeed'?'cruise':'style',value);},
                 // CWorld::ProcessLineOfSight against the world's own fixed collision; with `flags`, CWorld::GetIsLineOfSightClear
                 // over the entity kinds they name: buildings (the fixed world), vehicles, peds (the player's included) and
                 // objects (any other body). Dummies are not bodies here.
                 lineOfSightClear:(from,to,flags)=>{
                  const a={x:from.x,y:from.z,z:-from.y},b={x:to.x,y:to.z,z:-to.y};
                  const d={x:b.x-a.x,y:b.y-a.y,z:b.z-a.z},length=Math.hypot(d.x,d.y,d.z);
                  if(length<=0)return true;
                  const ray=new RAPIER.Ray(a,{x:d.x/length,y:d.y/length,z:d.z/length});
                  if(!flags)return !sim.world.castRay(ray,length,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
                  if(flags.vehicles&&fleet?.vehicleBlocksRay(ray,length))return false;
                  if(!flags.buildings&&!flags.objects&&!flags.peds)return true;
                  const vehicles=fleet?.vehicleBodyHandles();
                  const blocks=(c:import('@dimforge/rapier3d-compat').Collider)=>{
                   const body=c.parent();
                   if(body&&vehicles?.has(body.handle))return false;
                   if(!body||body.isFixed())return flags.buildings;
                   if(c.handle===sim.playerCollider.handle||pedestrians?.pedPosition(c.handle))return flags.peds;
                   return flags.objects;
                  };
                  return !sim.world.castRay(ray,length,true,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,undefined,blocks);
                 },
                 // FindObjectsIntersectingCube tests each entity's bounding sphere against the box; the collider
                 // bounds stand in for it. The handles are gathered first and sorted into the lists after the query.
                 pickupsInBubble:(p,radius)=>pickups.anyInBubble(p,radius),
                 moneyPickupsInBubble:(p,radius)=>pickups.moneyInBubble(p,radius)||moneyDrops.anyInSphere({x:p.x,y:p.z,z:-p.y},radius),
                 vehicleInSphere:(p,radius)=>fleet?.vehicleInSphere({x:p.x,y:p.z,z:-p.y},radius)??false,
                 // The vehicle pool: the fleet's cars, bikes, boats and aircraft, by their positions in native axes.
                 vehicleOfModelsInBox:(models,min,max)=>{
                  for(const set of [fleet?.cars,fleet?.bikes,fleet?.boats,fleet?.planes])for(const v of set??[]){
                   if(v.disposed||!models.has(v.modelId))continue;
                   const t=('car' in v&&v.car?v.car.body:(v as {body:import('@dimforge/rapier3d-compat').RigidBody}).body).translation(),x=t.x,y=-t.z,z=t.y;
                   if(x>=min.x&&x<=max.x&&y>=min.y&&y<=max.y&&z>=min.z&&z<=max.z)return true;
                  }
                  return false;
                 },
                 areaOccupied:(min,max,kinds)=>{
                  if(kinds.vehicles&&fleet?.vehicleInBox({x:min.x,y:min.z,z:-max.y},{x:max.x,y:max.z,z:-min.y}))return true;
                  if(!kinds.buildings&&!kinds.peds&&!kinds.objects&&!kinds.dummies)return false;
                  const found:import('@dimforge/rapier3d-compat').Collider[]=[];
                  sim.world.collidersWithAabbIntersectingAabb({x:(min.x+max.x)/2,y:(min.z+max.z)/2,z:-(min.y+max.y)/2},{x:(max.x-min.x)/2,y:(max.z-min.z)/2,z:(max.y-min.y)/2},c=>{found.push(c);return true;});
                  if(!found.length)return false;
                  const vehicleBodies=fleet?.vehicleBodyHandles();
                  return found.some(c=>{
                   if(c.isSensor())return false;
                   if(scriptObjectViews?.objectForCollider(c.handle)!==undefined)return kinds.objects;
                   const body=c.parent();
                   if(body&&vehicleBodies?.has(body.handle))return false;
                   if(c.handle===sim.playerCollider.handle||pedestrians?.pedPosition(c.handle))return kinds.peds;
                   const kind=importedScene?.sources.get(c.handle)?.entityKind;
                   if(kind==='dummy')return kinds.dummies;
                   if(kind==='object')return kinds.objects;
                   return body?.isFixed()!==false?kinds.buildings:kinds.objects;
                  });
                 },
                 scriptPedDeadCandidates:ped=>{
                  if(ped!==undefined&&asRider(ped))throw new UnsupportedScmCommand(-1,0,'CAN_CHAR_SEE_DEAD_CHAR','Vehicle-occupant scanners are not modelled');
                  return pedestrians?.deadPedCandidates(ped===undefined?'player':onFoot(ped)!)??[];
                 },
                 nearestEntryExit:(x,y,radius)=>entryExits?.findNearest(x,y,radius)?.index,
                 entryExitRadarPosition:(index,point)=>entryExits?.radarPosition(index,point)??point,
                 // The one event a browser ped answers, and whether it is still answering it.
                 scriptPedRespondingTo:(ped,event)=>{
                  const p=onFoot(ped);
                  if(!p||p.event?.type!==event)return false;
                  return p.retaliate>0||p.flee>0||!!p.gunReact;
                 },
                 randomVehicleInMemory:()=>{
                  const model=fleet?.civilianModelInMemory();
                  if(model===undefined)return undefined;
                  const vehicleClass=fleet?.vehicleClass(model);
                  // CStreaming answers with the class the model belongs to; an unclassed model has none to give.
                  return vehicleClass===undefined?undefined:{model,vehicleClass:Number(vehicleClass)||0};
                 },
                 // A browser ped carries one weapon; WEAPON.DAT's own kind says whether it is a melee one.
                 scriptPedActiveWeapon:ped=>{
                  const rider=asRider(ped),type=rider?.weapon?.type??rider?.populationSeat?.weapon??onFoot(ped)?.weaponType??0;
                  return {type,melee:weaponById(type)?.kind==='melee'};
                 },
                 // IS_CHAR_SHOOTING reads bFiringWeapon, set by a shot rather than by holding the drive-by pose.
                 scriptPedShooting:ped=>{
                  const r=asRider(ped);return r?!r.gone&&r.health>0&&!r.car.wrecked&&!!r.driveBy?.shotThisStep:!!onFoot(ped)?.gunState?.active;
                 },
                 warpScriptPedToCoord:(ped,position)=>{const p=onFoot(ped);if(p)pedestrians?.warpToCoord(p,{x:position.x,y:position.z,z:-position.y});},
                 scriptPedIsPlayingAnim:(ped,animation)=>{const p=onFoot(ped);return p?!!pedestrians?.isPlayingAnim(p,animation):!!scriptRiderClip(ped,animation);},
                 setScriptPedArea:(ped,area)=>{const p=onFoot(ped);if(p)p.areaCode=area;},
                 // A rider's table too (TWAR7 sets OG Loc's hate for Freddy's type with him on CJ's bike).
                 setScriptPedRelationship:(ped,relationship,pedType)=>{const p=onFoot(ped)??asRider(ped);if(p)pedestrians?.setRelationship(p,relationship,pedType);},
                 clearScriptPedRelationship:(ped,relationship,pedType)=>{const p=onFoot(ped)??asRider(ped);if(p)pedestrians?.clearRelationship(p,relationship,pedType);},
                 // CLEAR_ALL_CHAR_RELATIONSHIPS empties one acquaintance, which is the list it names.
                 clearScriptPedRelationships:(ped,relationship)=>{const p=onFoot(ped)??asRider(ped);if(p&&pedestrians)pedestrians.acquaintanceOf(p).clear(relationship);},
                 // What CPed keeps whichever body the browser builds it as: read off the old as it gets in or out of a car.
                 scriptPedCarried:ped=>{
                  const rider=asRider(ped),foot=onFoot(ped),p=foot??rider;
                  return p&&{
                   pedType:pedTypeName(p),defendMult:p.defendMult,headingChange:p.headingChange,acquaintance:p.acquaintance,
                   decisionMaker:p.decisionMaker,noCriticalHits:p.noCriticalHits,neverTargeted:p.neverTargeted,
                   canBeShotInVehicle:rider?.canBeShotInVehicle??foot?.flags?.canBeShotInVehicle,
                   cantBeDraggedOut:rider?.cantBeDraggedOut??foot?.flags?.cantBeDraggedOut,
                   stayInSamePlace:rider?.stayInSamePlace??foot?.flags?.stayInSamePlace,
                   stayOnBike:rider?.stayOnBike??foot?.flags?.stayOnBike,
                   renderScorched:p.renderScorched,ranges:p.ranges&&{...p.ranges},threatScanner:p.threatScanner,driveScan:driveScanRefs.get(p),
                   lastDamagedBy:p.lastDamagedBy,lastWeaponDamage:p.lastWeaponDamage,drowned:p.drowned,wantedByPolice:p.wantedByPolice,bulletProofVest:p.bulletProofVest,
                  };
                 },
                 carryScriptPed:(ped,carried)=>{
                  const kept=carried as {defendMult?:number;headingChange?:number;pedType?:string;acquaintance?:NativeAcquaintance;decisionMaker?:number;noCriticalHits?:boolean;neverTargeted?:boolean;canBeShotInVehicle?:boolean;cantBeDraggedOut?:boolean;stayInSamePlace?:boolean;stayOnBike?:boolean;renderScorched?:boolean;ranges?:ScriptRider['ranges'];threatScanner?:PedThreatScanSettings;driveScan?:DriveScanRef}&Pick<Pedestrian,'lastDamagedBy'|'lastWeaponDamage'|'drowned'|'wantedByPolice'|'bulletProofVest'>;
                  const body=asRider(ped)??onFoot(ped);
                  if(body){
                   body.threatScanner=kept.threatScanner;
                   body.wantedByPolice=kept.wantedByPolice;
                   body.bulletProofVest=kept.bulletProofVest;
                   body.lastDamagedBy=kept.lastDamagedBy;body.lastWeaponDamage=kept.lastWeaponDamage;body.drowned=kept.drowned;
                   if(kept.driveScan){kept.driveScan.body=body;driveScanRefs.set(body,kept.driveScan);}
                  }
                  const r=asRider(ped);if(r){r.defendMult=kept.defendMult??r.defendMult;r.headingChange=kept.headingChange??r.headingChange;r.pedType=kept.pedType??r.pedType;r.acquaintance=kept.acquaintance;r.decisionMaker=kept.decisionMaker;r.noCriticalHits=kept.noCriticalHits;r.neverTargeted=kept.neverTargeted;r.canBeShotInVehicle=kept.canBeShotInVehicle;r.cantBeDraggedOut=kept.cantBeDraggedOut;r.stayInSamePlace=kept.stayInSamePlace;r.stayOnBike=kept.stayOnBike;r.renderScorched=kept.renderScorched;r.ranges=kept.ranges;return;}
                  // A body on foot keeps the ped type its model gives it, as one the script made on foot has.
                  const p=onFoot(ped);if(!p)return;
                  if(kept.defendMult!==undefined)p.defendMult=kept.defendMult;
                  if(kept.headingChange!==undefined)p.headingChange=kept.headingChange;
                  if(kept.acquaintance)p.acquaintance=kept.acquaintance;
                  if(kept.decisionMaker!==undefined)p.decisionMaker=kept.decisionMaker;
                  if(kept.noCriticalHits!==undefined)p.noCriticalHits=kept.noCriticalHits;
                  if(kept.neverTargeted!==undefined)p.neverTargeted=kept.neverTargeted;
                  if(kept.canBeShotInVehicle!==undefined)pedestrians?.setFlag(p,'canBeShotInVehicle',kept.canBeShotInVehicle);
                  if(kept.cantBeDraggedOut!==undefined)pedestrians?.setFlag(p,'cantBeDraggedOut',kept.cantBeDraggedOut);
                  if(kept.stayInSamePlace!==undefined)pedestrians?.setFlag(p,'stayInSamePlace',kept.stayInSamePlace);
                  if(kept.stayOnBike!==undefined)pedestrians?.setFlag(p,'stayOnBike',kept.stayOnBike);
                  if(kept.renderScorched!==undefined)p.renderScorched=kept.renderScorched;
                  if(kept.ranges)p.ranges=kept.ranges;
                 },
                 setScriptPedFlag:(ped,flag,value)=>{
                  const p=onFoot(ped);if(p)pedestrians?.setFlag(p,flag,value);
                  else{const r=asRider(ped);if(r&&(flag==='canBeShotInVehicle'||flag==='cantBeDraggedOut'||flag==='stayInSamePlace'||flag==='stayOnBike'))r[flag]=value;}
                 },
                 setScriptPickupMoneyPerDay:(handle,money)=>{pickups.patchGenerated(`script:${handle}`,{revenueRate:money});},
                 // bNoCriticalHits is the command's own value inverted.
                 setScriptPedCriticalHits:(ped,suffers)=>{const p=onFoot(ped);if(p)p.noCriticalHits=!suffers;else{const r=asRider(ped);if(r)r.noCriticalHits=!suffers;}},
                 recolourScriptVehicleExtras:(car,tertiary,quaternary)=>{if(isScriptCar(car))fleet?.recolourCar(car,tertiary,quaternary,2);},
                 setScriptVehicleFreebies:(car,on)=>{if(isScriptCar(car))car.freebies=on;},
                 setScriptVehicleCarCheats:(car,on)=>{if(isScriptDrivable(car))car.useCarCheats=on;},
                 takeOffPlayerGoggles:animate=>{weapons.takeOffGoggles(animate);},
                 setVisionEffect:(kind,on)=>{weapons.setVisionEffect(kind,on);},
                 forceDeathRestart:()=>{gameLogic.forceDeathRestart(gameTimeMs,gameLogicWorld);},
                 nightVisionActive:()=>weapons.vision==='nightvision',
                 // Shared FireOneInstantHitRound backend, also used by the Predator's fixed twin guns.
                 fireSingleRound:(from,to,intensity)=>{
                  weapons.fireInstantHitRound({x:from.x,y:from.z,z:-from.y},{x:to.x,y:to.z,z:-to.y},intensity);
                 },
                 vehicleModelValue:model=>fleet?.modelMonetaryValue(model)??0,
                 setScriptVehicleRoll:(car,roll)=>{
                  type Turnable={rotation():{x:number;y:number;z:number;w:number};setRotation(q:{x:number;y:number;z:number;w:number},wake:boolean):void};
                  const body=(car as {car?:{body?:Turnable}}).car?.body??(car as {body?:Turnable}).body;if(!body)return;
                  // The heading from the forward axis (the body's local -z) across the ground, then the world-y turn,
                  // which is a turn about -z in the renderer's frame: q = turn(-z, roll) x turn(y, heading).
                  const r=body.rotation(),q=new Quaternion(r.x,r.y,r.z,r.w),f=new Vector3(0,0,-1).applyQuaternion(q);
                  const heading=Math.atan2(-f.x,-f.z),yaw=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),heading);
                  const turned=new Quaternion().setFromAxisAngle(new Vector3(0,0,-1),roll).multiply(yaw);
                  body.setRotation({x:turned.x,y:turned.y,z:turned.z,w:turned.w},true);
                 },
                 setScriptPedBulletProofVest:(ped,on)=>{const p=onFoot(ped)??asRider(ped);if(p)p.bulletProofVest=on;},
                 playerAnimTotalTime:animation=>{const view=render.nativeCharacter;return view&&(view.reactionName??'').toLowerCase()===animation.toLowerCase()?(view.reactionDuration(view.reactionName!)??0)*1000:undefined;},
                 scriptPedAnimTotalTime:(ped,animation)=>{
                  const p=onFoot(ped);if(p)return pedestrians?.animTotalTime(p,animation);
                  const clip=scriptRiderClip(ped,animation);return clip&&clip.duration*1000;
                 },
                 playerDucking:()=>!!sim.player.crouched,
                 scriptPedDucking:ped=>!!onFoot(ped)?.actor.player.crouched,
                 playerClimbing:()=>!!sim.climb,
                 playerStuckUnderCar:()=>playerStuckUnderCar,
                 scriptPedStuckUnderCar:ped=>!!onFoot(ped)?.stuckUnderCar,
                 addScriptSmokeParticle:(position,velocity,r,g,b,a,size,life)=>{worldFx.scriptSmoke([...position],[...velocity],r,g,b,a,size,life);},
                 scriptVehicleBlockingCar:car=>{const entity=(car as {obstructingEntity?:{disposed?:boolean;modelId?:number}}).obstructingEntity;return entity&&!entity.disposed&&entity.modelId!==undefined?{entity,model:entity.modelId}:undefined;},
                 playerPressingHorn:()=>!!(worldCar?.occupied||fleet?.occupied||fleet?.occupiedBike)&&(input.down('CapsLock')||input.down('KeyH')),
                 populationZoneType:()=>fleet?.pedZone()?.zoneType??0,
                 setWorldWeekDay:day=>{sim.weekDay=day;},
                 preloadAnimationBlock:block=>{void pedestrians?.scriptAnimation(block,'');},
                 // CAutomobile::SetTaxiLight (0x6A3740) on a script's car, or (none named) the one the player drives.
                 setTaxiLight:(car,on)=>{const c=(car!==undefined?car:worldCar?.occupied?worldCar:fleet?.occupied) as {taxiLight?:boolean}|undefined;if(c&&'taxiLight' in c)c.taxiLight=on;},
                 // SLIDE_OBJECT's FindObjectsIntersectingAngledCollisionBox asks vehicles and peds only (the player among
                 // them), not other objects or buildings.
                 scriptObjectBlockedAt:(handle,from,to)=>{
                  const body=scriptObjectViews?.bodyOf(handle);if(!body)return false;
                  const offset={x:to.x-from.x,y:to.z-from.z,z:-(to.y-from.y)};
                  // Built only once something not fixed overlaps the object (most steps meet nothing).
                  let vehicles:Set<number>|undefined,peds:Set<number>|undefined;
                  const counts=(c:{handle:number;parent():{handle:number}|null})=>{
                   if(!vehicles||!peds){
                    vehicles=new Set([...(fleet?.cars??[])].map(car=>car.car.body.handle));
                    for(const v of [...fleet?.bikes??[],...fleet?.boats??[],...fleet?.planes??[]])vehicles.add(v.body.handle);
                    peds=new Set((pedestrians?.targets(true)??[]).map(p=>p.handle));peds.add(sim.playerCollider.handle);
                   }
                   return peds.has(c.handle)||vehicles.has(c.parent()?.handle??-1);
                  };
                  // Each collider's pose from the body's and its own offset on it: a collider's world pose is only
                  // brought up to the body's at the next step.
                  const b=body.translation(),q=body.rotation(),at={x:b.x+offset.x,y:b.y+offset.y,z:b.z+offset.z};
                  const turn=(v:{x:number;y:number;z:number})=>{const tx=2*(q.y*v.z-q.z*v.y),ty=2*(q.z*v.x-q.x*v.z),tz=2*(q.x*v.y-q.y*v.x);
                   return {x:v.x+q.w*tx+(q.y*tz-q.z*ty),y:v.y+q.w*ty+(q.z*tx-q.x*tz),z:v.z+q.w*tz+(q.x*ty-q.y*tx)};};
                  for(let i=0;i<body.numColliders();i++){
                   const c=body.collider(i);if(!c.isEnabled())continue;
                   const l=c.translationWrtParent()??{x:0,y:0,z:0},r=c.rotationWrtParent()??{x:0,y:0,z:0,w:1},d=turn(l);
                   const rot={w:q.w*r.w-q.x*r.x-q.y*r.y-q.z*r.z,x:q.w*r.x+q.x*r.w+q.y*r.z-q.z*r.y,y:q.w*r.y-q.x*r.z+q.y*r.w+q.z*r.x,z:q.w*r.z+q.x*r.y-q.y*r.x+q.z*r.w};
                   if(sim.world.intersectionWithShape({x:at.x+d.x,y:at.y+d.y,z:at.z+d.z},rot,c.shape,RAPIER.QueryFilterFlags.EXCLUDE_FIXED,undefined,undefined,body,counts))return true;
                  }
                  return false;
                 },
                 setScriptPedCarryPose:(ped,clip)=>{
                  const p=onFoot(ped);if(!p)return;const generation=(scriptCarryPoseGenerations.get(p)??0)+1;scriptCarryPoseGenerations.set(p,generation);
                  if(!clip){p.view.setCarryPose(undefined);return;}
                  const name=clip.toLowerCase();if(p.view.hasReaction(name)){p.view.setCarryPose(name);return;}
                  void pedestrians?.scriptAnimation('CARRY',clip).then(animation=>{if(!animation||scriptCarryPoseGenerations.get(p)!==generation||!pedestrians?.holdsScripted(p)||p.health<=0)return;p.view.installReactions({[name]:animation});p.view.setCarryPose(name);});
                 },
                 setPlayerCarryPose:clip=>{
                  const view=render.nativeCharacter,generation=++carryPoseGeneration;if(!view)return;
                  if(!clip){view.setCarryPose(undefined);return;}
                  const name=clip.toLowerCase();if(view.hasReaction(name)){view.setCarryPose(name);return;}
                  void pedestrians?.scriptAnimation('CARRY',clip).then(animation=>{if(!animation||generation!==carryPoseGeneration||render.nativeCharacter!==view)return;view.installReactions({[name]:animation});view.setCarryPose(name);});
                 },
                 anyPedNear:(at,radius,except,exceptPlayer)=>{
                  const me=sim.player.position;if(!exceptPlayer&&Math.hypot(me.x-at.x,-me.z-at.y,me.y-at.z)<radius)return true;
                  return !!pedestrians?.anyNear(at,radius,except?onFoot(except):undefined);
                 },
                 scriptPedAnimProgress:(ped,animation)=>{
                  const p=onFoot(ped);if(p)return pedestrians?.animProgress(p,animation);
                  const state=scriptRiderClip(ped,animation);
                  return state&&state.duration>0?scriptRiderClipTime(state.clip,state.duration,gameTimeMs)/state.duration:undefined;
                 },
                 setScriptPedAnim:(ped,animation,change)=>{if(ped===undefined){if(render.nativeCharacter)setCharacterAnim(render.nativeCharacter,animation,change);return;}const p=onFoot(ped);if(p)pedestrians?.setAnim(p,animation,change);},
                 playerAnimProgress:animation=>{const view=render.nativeCharacter;return view&&(view.reactionName??'').toLowerCase()===animation.toLowerCase()?view.reactionProgress:undefined;},
                 stopPedSpeech:ped=>{sound.nativeEngine?.stopPedSpeech(ped);},
                 pedSpeechPlaying:ped=>sound.nativeEngine?.pedSpeechPlaying(ped)??false,
                 sayPedContext:(phrase,position,ped,forceAudible,frontEnd)=>{
                  const camera=render.camera.position;
                  if((camera.x-position.x)**2+(camera.y-position.z)**2+(camera.z+position.y)**2>=40**2)return -1;
                  const voice=painVoice(!ped,(ped as {pedType?:string}|undefined)?.pedType);
                  return sound.nativeEngine?.scriptSpeechContext(phrase,position,ped,voice,forceAudible,frontEnd)??-1;
                 },
                 hideScriptPedWeapon:(ped,hidden)=>{const p=onFoot(ped);if(p)pedestrians?.hideWeapon(p,hidden);},
                 // CExplosion::AddExplosion, which the weapon system already runs for its own blasts.
                 addExplosion:(position,type,options)=>{weapons.debugExplosion({x:position.x,y:position.z,z:-position.y},type,options?.sound??true);},
                 // vehicleFlags.bTyresDontBurst inverted: a shot wheel keeps its air.
                 setScriptVehicleCanBurstTyres:(car,canBurst)=>{(car as ScriptCar).tyresDontBurst=!canBurst;},
                 setScriptVehicleHeavy:(car,heavy)=>{(car as {heavy?:boolean}).heavy=heavy;},
                 // physicalFlags.bInvulnerable on a car: a shot from anyone but the player leaves it alone.
                 setScriptVehicleOnlyDamagedByPlayer:(car,enabled)=>{(car as ScriptCar).onlyDamagedByPlayer=enabled;},
                 projectilesInBox:(min,max,destroy)=>weapons.projectilesInBox(min,max,destroy),
                 setScriptVehicleHeatSeekTargetable:(car,targetable)=>{(car as {hsTargetable?:boolean}).hsTargetable=targetable;},
                 recolourScriptVehicle:(car,primary,secondary)=>{if(isScriptCar(car))fleet?.recolourCar(car,primary,secondary);},
                 scriptPedLastDamagedBy:ped=>(onFoot(ped)??asRider(ped))?.lastDamagedBy,
                 scriptPedLastWeaponDamage:ped=>(onFoot(ped)??asRider(ped))?.lastWeaponDamage??-1,
                 clearScriptPedLastWeaponDamage:ped=>{const p=onFoot(ped)??asRider(ped);if(p)p.lastWeaponDamage=-1;},
                 clearScriptPedLastDamagedBy:ped=>{const p=onFoot(ped)??asRider(ped);if(p)p.lastDamagedBy=undefined;},
                 playerLastWeaponDamage:()=>sim.lastWeaponDamage,
                 clearPlayerLastWeaponDamage:()=>{sim.lastWeaponDamage=-1;},
                 // CUpsideDownCarCheck::IsCarUpsideDown; a vehicle without the car's wheel contacts is judged by its up alone.
                 scriptVehicleUpsideDownForCheck:car=>{if(isScriptCar(car))return car.upsideDownForCheck();const q=(car as {car:{body:import('@dimforge/rapier3d-compat').RigidBody}}).car.body.rotation();return 1-2*(q.x*q.x+q.z*q.z)<0;},
                 scriptVehicleDriverSeated:car=>isScriptCar(car)&&scriptVehicleDriverSeated(car),
                 scriptVehicleDriverPed:car=>{
                  if(!isScriptCar(car)||car.disposed||car.occupied)return undefined;
                  let rider=scriptRiderInSeat(car,'driver')??borrowedTrafficDrivers.get(car);
                  if(!rider){const seat=police?.scriptDriverInSeat(car)??emergency?.scriptDriverInSeat(car)??driveby?.scriptDriverInSeat(car);if(seat)rider=borrowPopulationSeat(seat).rider;}
                  if(!rider){
                   const owner=traffic,driver=owner?.scriptDriverInSeat(car);if(!owner||!driver)return undefined;
                   const ref=occupants.driverModel(car),model=pedestrians?.modelNameForRef(ref)??ref;
                   const stats=pedestrians?.pedModelStats(ref),kept=owner.escapeDriverInSeat(car);
                   let wantedByPolice=kept?.wantedByPolice;
                   rider={rider:true,car,seat:'driver',model,pedType:kept?.pedType??stats?.pedType,defendMult:kept?.defendMult??stats?.defend,
                    decisionMaker:kept?.decisionMaker,
                    get wantedByPolice(){return wantedByPolice;},set wantedByPolice(wanted){wantedByPolice=wanted;if(kept)kept.wantedByPolice=wanted;},
                    heading:car.heading(),accuracy:60,gone:false,invulnerable:false,
                    get health(){return driver.health;},set health(health){owner.setScriptDriverHealth(car,health);},
                    get armour(){return driver.armour??0;},set armour(armour){driver.armour=armour;}};
                   borrowedTrafficDrivers.set(car,rider);
                  }
                  return {ped:rider,model:rider.model,pedType:nativePedType(rider.pedType)??4};
                 },
                 scriptVehicleRouteNodes:car=>isScriptDrivable(car)?scriptCars.routeNodes(car):undefined,
                 scriptVehicleMaximumPassengers:car=>(car as ScriptCar).maximumPassengers,
                 burstScriptVehicleTyre:(car,wheel)=>{if(isScriptCar(car))car.burstTyre(wheel,true);},
                 scriptCarComponents:car=>isScriptCar(car)?car:undefined,
                 scriptVehicleColours:car=>{const indices=(car as {assets?:{colourIndices?:readonly number[]}}).assets?.colourIndices;return {primary:indices?.[0]??0,secondary:indices?.[1]??0,tertiary:indices?.[2]??0,quaternary:indices?.[3]??0};},
                 claimScriptVehicle:car=>{(car as {missionCar?:boolean}).missionCar=true;},
                 vehicleModelType:model=>fleet?fleet.vehicleIdeType(model):null,
                 scriptVehicleWaitingForCollision:car=>isScriptCar(car)?!!car.settleSpawnGround||car.waitingForCollision:
                  (isScriptBike(car)||car instanceof WorldBoat||car instanceof WorldPlane)&&!!car.settleSpawnGround,
                 // CTheScripts::bDrawCrossHair is one setting: the circle and the photo effect each clear the other.
                 setForceCrosshair:state=>{weapons.forceCrosshair=state;weapons.photoCameraEffect=false;},
                 setPhotoCameraEffect:on=>{weapons.photoCameraEffect=on;weapons.forceCrosshair=false;},
                 setScriptPlaneGear:(vehicle,up)=>{if(vehicle instanceof WorldPlane)vehicle.setGear(up);},
                 scriptPlaneGearStatus:vehicle=>vehicle instanceof WorldPlane?vehicle.gearStatus:0,
                 scriptPlaneStartsInAir:vehicle=>{if(vehicle instanceof WorldPlane)vehicle.startsInAir();},
                 scriptVehicleIsDead:car=>{const v=car as {wrecked?:boolean;drowning?:boolean;disposed?:boolean};return v.disposed===true||v.wrecked===true||v.drowning===true;},
                 entryTarget:ped=>{
                  if(ped!==undefined){
                   const order=onFoot(ped)?.order;
                   if(order?.kind==='enterCar')return {handle:order.vehicle,approaching:order.waitingSeat===undefined};
                   if(order?.kind==='standStill'&&order.boardingVehicle!==undefined)return {handle:order.boardingVehicle,approaching:false};
                   return;
                  }
                  // A close, shuffle or pickup is still part of entering. A dismount or exit isn't.
                  const target=carEntry.entering?carEntry.car:bikeApproach?.bike??
                   (bikeMount.entering?bikeMount.bike:undefined);
                  if(target)return target.disposed?undefined:{entity:target,model:target.modelId,
                   approaching:carEntry.phase==='approach'||bikeApproach!==undefined};
                  if(playerTasks.entryVehicle!==undefined)return {handle:playerTasks.entryVehicle,approaching:true};
                  for(const plane of fleet?.planes??[])if(!plane.disposed&&plane.entry?.phase==='getin')return {entity:plane,model:plane.modelId,approaching:false};
                 },
                 vehicleModelClass:model=>fleet?.vehicleClass(model),
                 sortOutScriptObjectCollisionWithCar:(object,car)=>{
                  // The native handler (0x1001e4364, tail 0x1001e4580) stores any vehicle pointer, including ZERO4's heli.
                  const vehicleBody=attachedBody(car);if(!vehicleBody?.isValid())return false;
                  const vehicle=car as {disposed?:boolean;nativeBody?:{boundsMin:{x:number;y:number;z:number};boundsMax:{x:number;y:number;z:number}};collisionBounds?:{min:number[];max:number[];radius:number};assets?:{collision?:{bounds:{min:number[];max:number[];radius:number}}};asset?:{collision?:{bounds:{min:number[];max:number[];radius:number}}}};
                  const n=vehicle.nativeBody,b=vehicle.collisionBounds??vehicle.assets?.collision?.bounds??vehicle.asset?.collision?.bounds;
                  const radius=n?Math.hypot(n.boundsMax.x-n.boundsMin.x,n.boundsMax.y-n.boundsMin.y,n.boundsMax.z-n.boundsMin.z)/2:b?Math.max(b.radius,Math.hypot(...b.max.map((v,i)=>v-b.min[i]))/2):undefined;
                  if(radius===undefined)return false;
                  const body=scriptObjectViews?.bodyOf(object);if(!body?.isValid())return undefined;
                  dropSortedOut(object);
                  const colliders:number[]=[];for(let i=0;i<body.numColliders();i++){const c=body.collider(i);c.setActiveHooks(RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS);colliders.push(c.handle);}
                  // Keyed on the bodies the car's colliders report as their parents, which the filter is handed.
                  const parents=new Set<number>([vehicleBody.handle]);for(let i=0;i<vehicleBody.numColliders();i++){const p=vehicleBody.collider(i).parent();if(p)parents.add(p.handle);}
                  const pairs=[...parents].map(p=>pairKey(body.handle,p));for(const pair of pairs)sim.ignoredBodyPairs.add(pair);
                  sortedOutCollisions.set(object,{vehicle,body:vehicleBody,radius,pairs,colliders});return true;
                 },
                 vehicleModelBounds:model=>fleet?fleet.modelBounds(model):undefined,
                 objectModelBounds:model=>scriptObjectViews?scriptObjectViews.modelBounds(model):undefined,
                 scriptVehicleDrownsOccupants:car=>isScriptCar(car)&&car.drowning&&!car.waterTight,
                 setScriptVehicleWatertight:(car,state)=>{(car as {waterTight?:boolean}).waterTight=state;},
                 scriptVehicleVisiblyDamaged:car=>isScriptCar(car)&&car.visiblyDamaged,
                 applyScriptVehicleForce:(car,force,offset)=>{const vehicle=car as {applyScriptForce?:(force:{x:number;y:number;z:number},offset:{x:number;y:number;z:number},basis?:NativeVehicleBasis)=>void};if(!vehicle.applyScriptForce)return false;vehicle.applyScriptForce(force,offset,scriptQuaternionBasisOf(car));return true;},
                 setScriptVehicleAirResistance:(car,multiplier)=>{if(!isScriptDrivable(car))return false;car.setAirResistanceMultiplier(multiplier);return true;},
                 setScriptPedListensToGroupCommands:(ped,listens)=>{const p=onFoot(ped);if(p)p.ignoresGroupCommands=!listens;},
                 playScriptRiderClip:(ped,o)=>{
                  const rider=asRider(ped);if(!rider)return;
                  const clip:NonNullable<ScriptRider['clip']>={name:o.name.toLowerCase(),started:gameTimeMs,loop:o.loop,hold:o.hold,seconds:o.seconds};rider.clip=clip;
                  void (pedestrians?.loadScriptAnimation(o.file,o.name)??Promise.resolve(undefined)).then(animation=>{if(rider.clip!==clip)return;if(!animation){clip.failed=true;return;}clip.animation=animation;clip.started=gameTimeMs;},()=>{clip.failed=true;});
                 },
                 scriptRiderClipDone:ped=>{
                  const rider=asRider(ped),clip=rider?.clip;if(!rider||!clip||clip.failed){if(rider)rider.clip=undefined;return true;}
                  if(!clip.animation)return false;
                  const elapsed=(gameTimeMs-clip.started)/1000,over=elapsed>=clip.seconds||!clip.loop&&elapsed>=clip.animation.duration;
                  if(over&&!clip.hold)rider.clip=undefined;
                  return over;
                 },
                 clearScriptRiderClip:ped=>{const rider=asRider(ped);if(rider)rider.clip=undefined;},
                 setPedFightingStyle:(ped,style,move)=>{
                  if(ped===undefined){
                   giveScriptMeleeAttack(weapons.inventory,style,move);progression.save();
                   // Fists and brass knuckles swing the style's own clips from here, so they are taken up again.
                   if(weapons.inventory.selected===0||weapons.inventory.selected===1)void weaponView.equip(weapons.inventory.selected);
                   return;
                  }
                  const p=onFoot(ped);if(p)pedestrians?.setFightingStyle(p,style,move);
                 },
                 setDarknessFilter:(enable,alpha)=>{postEffects.scriptDarknessFilterSwitch(enable,alpha);},
                 setHeatHazeFX:enable=>{postEffects.heatHazeFX=enable;},
                 playerStreetGroupFollowers:()=>(pedestrians?.streetFollowers()??0)+carEntry.ridingFollowers(),
                 playerStreetGroupMembers:()=>pedestrians?.streetGroupMembers().map(p=>({ped:p,pedType:nativePedType(p.pedType)??4,model:p.modelRef}))??[],
                 orderPlayerGroup:follow=>pedestrians?.orderFollowers(follow),
                 setScriptPedFollowsPlayer:(ped,follows,stay)=>{
                  const p=onFoot(ped);if(!p||p.follow===follows)return;
                  p.follow=follows;
                  p.holdPosition=follows&&stay&&!p.ignoresGroupCommands?{...p.actor.player.position}:undefined;
                  if(!follows)p.foe=undefined;
                 },
                 setEntryExitGroupWarping:(x,y,radius,on)=>{entryExits?.setAcceptNpcGroupNear(x,y,radius,on);},
                 setScriptPedDriveBy:(ped,task)=>{
                  const rider=asRider(ped);if(!rider)return undefined;
                  let active=rider.driveBy;
                  const current=active?.target;
                  let keep=false;
                  if(current&&current.kind!=='live'){
                   // 0x46D3A7 compares the old entity reference to the new ped operand, even when a car is supplied.
                   const pedTarget=task.targetPed>=0?task.targetPed:undefined;
                   const stillHasPed=current.kind==='ped'&&mission?.runtime.world?.pedExists?.(current.handle);
                   const stillHasCar=current.kind==='vehicle'&&mission?.runtime.world?.vehicleExists?.(current.handle);
                   keep=!stillHasCar&&(stillHasPed?current.handle:undefined)===pedTarget;
                  }
                  if(!keep||!active){
                   const offset={x:task.x,y:task.y,z:task.z};
                   const target=task.targetVehicle>=0?{kind:'vehicle' as const,handle:task.targetVehicle,offset}
                    :task.targetPed>=0?{kind:'ped' as const,handle:task.targetPed,offset}:{kind:'point' as const,x:task.x,y:task.z,z:-task.y};
                   active=rider.driveBy=newScriptDriveBy(target,task.radius,task.fireRate,task.rightHandCarSeat,task.type);
                   rider.groupDriveBy=undefined;
                  }
                  const held=active;
                  return {
                   running:()=>rider.driveBy===held&&!held.finished&&!rider.gone&&rider.health>0&&!rider.car.disposed&&!rider.car.wrecked,
                   cancel:()=>{if(rider.driveBy===held)rider.driveBy=undefined;},
                  };
                 },
                 clearScriptPedDriveBy:ped=>{const rider=asRider(ped);if(rider)rider.driveBy=undefined;},
                 scriptObjectBaseOffset:handle=>scriptObjectViews?.baseOffset(handle)??0,
                 scriptObjectSectorBounds:object=>scriptObjectViews?.sectorBounds(object),
                 scriptObjectOnScreen:object=>{
                  const radius=scriptObjectViews?.boundingSphere(object,objectScreenCenter);
                  // A model can still be downloading when the next script instruction runs.
                  if(radius===undefined){const p=object.position;objectScreenCenter.set(p.x,p.z,-p.y);}
                  return !populationOutsideView(render.camera,objectScreenCenter,radius??1);
                 },
                 // The bone's world matrix: its columns are the bone's own axes, turned back from the renderer's
                 // (x, z, -y) into native rows.
                 scriptPedBoneMatrix:(ped,tag)=>{
                  const view=ped==='player'?render.nativeCharacter:(ped as {view?:import('./render/NativeCharacter').NativeCharacter}).view;
                  const m=view?.boneMatrix(tag,boneScratch);if(!m)return undefined;
                  const e=m.elements,n=(x:number,y:number,z:number)=>({x,y:-z,z:y}),unit=(v:{x:number;y:number;z:number})=>{const l=Math.hypot(v.x,v.y,v.z)||1;return {x:v.x/l,y:v.y/l,z:v.z/l};};
                  return {position:n(e[12],e[13],e[14]),right:unit(n(e[0],e[1],e[2])),forward:unit(n(e[4],e[5],e[6])),up:unit(n(e[8],e[9],e[10]))};
                 },
                 // Both rotation commands multiply their local vector by the vehicle matrix (iOS 0x1002cb268).
                 setScriptVehicleTurnSpeed:(car,speed,add)=>{
                  const body=attachedBody(car);
                  if(!body?.isValid())return;
                  const type=body.bodyType();
                  if(type!==RAPIER.RigidBodyType.Dynamic&&type!==RAPIER.RigidBodyType.KinematicVelocityBased&&!(car as ScriptCar).frozen)return;
                  const basis=scriptQuaternionBasisOf(car);
                  if(basis){const rate=inFrame(basis,speed);scriptVelocity.set(rate.x,rate.z,-rate.y);}
                  else scriptVelocity.set(speed.x,speed.z,-speed.y).applyQuaternion(scriptVehicleRotation.copy(body.rotation()));
                  setScriptVehicleAngularVelocity(body,scriptVelocity,add);
                 },
                 explosionInArea:(type,min,max)=>weapons.explosionSlots.inArea(type,min,max),
                 scriptVehicleBaseOffset,
                 clearSpaceForScriptVehicle:car=>{if(isScriptDrivable(car)||car instanceof WorldPlane||car instanceof WorldBoat||car instanceof WorldTrain)fleet?.clearSpaceFor(car);},
                 rejoinScriptVehicleRoads:car=>{if(isScriptDrivable(car))scriptCars.rejoinRoads(car);},
                 resumeScriptVehicleAfterWarp:car=>{
                  // A remote car with a new road link can drive at the link's height until it returns to physics range.
                  if(isScriptCar(car)&&car.missionCar&&!car.playersVehicle&&scriptCars.routeNodes(car)&&!car.inActiveRange())car.waitingForCollision=false;
                 },
                 createScriptUser3dMarker:(x,y,z,colour)=>markers3d.userMarkerSet(x,y,z,HUD_COLOURS[colour]??[0,0,0]),
                 removeScriptUser3dMarker:index=>{markers3d.userMarkerDelete(index);},
                 createScriptBirds:(from,to,count,biome)=>{birds.createNumberOfBirds([...from],[...to],count,biome===0?'water':biome===1?'desert':'normal',false);},
                 setScriptVehicleClumpAlpha:(vehicle,alpha)=>{(vehicle as {setClumpAlpha(value:number):void}).setClumpAlpha(alpha);},
                 playerSwimming:()=>sim.player.swimming,
                 // A script's ped swims only under TASK_SWIM_TO_COORD; the world's peds drown in deep water.
                 scriptPedSwimming:ped=>{const p=onFoot(ped);return !!p&&p.order?.kind==='swim'&&p.actor.player.swimming;},
                 giveScriptVehicleNitro:(car,boosts)=>{const c=car as Partial<ScriptCar>;c.car?.nitrousControl?.(boosts,0,0,undefined,false);},
                 setScriptPedSwimSpeed:(ped,speed)=>{const p=onFoot(ped);if(p)pedestrians?.setSwimSpeed(p,speed);},
                 playerSwimState:()=>sim.player.swimming?sim.player.swimState:0,
                 gangWarFightingGoingOn:()=>!!gangWars?.gangWarFightingGoingOn(),
                 gangWarGoingOn:()=>!!gangWars?.gangWarGoingOn(),
                 setUpScriptSkip:(position,heading,afterMission,vehicle,finishedByScript)=>{gameLogic.setUpSkip(position,heading,afterMission,vehicle,finishedByScript,gameTimeMs,skipWorld);},
                 clearScriptSkip:()=>{gameLogic.clearSkip(false,skipWorld);},
                 isScriptSkipWaitingForFadeIn:()=>gameLogic.isSkipWaitingForScriptToFadeIn(),
                 carPathAreas:()=>scriptCars.pathAreas({x:sim.player.position.x,z:sim.player.position.z}),
                 scriptVehicleLastDamagedBy:car=>(car as ScriptCar).lastDamagedBy,
                 scriptVehicleLastWeaponDamage:car=>(car as ScriptCar).lastWeaponDamage,
                 clearScriptVehicleLastDamagedBy:car=>{(car as ScriptCar).lastDamagedBy=undefined;},
                 clearScriptVehicleLastWeaponDamage:car=>{(car as ScriptCar).lastWeaponDamage=-1;},
                 messageShowing:()=>hud.messageShowing,
                 cameraSource:()=>{const p=render.camera.position;return {x:p.x,y:-p.z,z:p.y};},
                 cameraFront:()=>{const d=render.camera.getWorldDirection(new Vector3());return {x:d.x,y:-d.z,z:d.y};},
                 cameraFov:()=>render.camera.fov,
                 setCameraInFrontOfPlayer:()=>{render.camDirectlyInFront=sim.player.heading;},
                 setCameraInFrontOfHeading:degrees=>{render.camDirectlyInFront=scriptYaw(degrees);},
                 scriptEmergencyServicesCar:(model,point)=>{emergency?.scriptGenerate(model,point);},
                 addBlood:(position,direction,amount)=>{worldFx.effects?.blood([position.x,position.y,position.z],[direction.x,direction.y,direction.z],amount,1);},
                 // CHud::HelpMessageDisplayed: the help box (or the stat box, which is the same one) is up.
                 helpMessageShowing:()=>hud.helpShowing(),
                 // IS_THIS_HELP_MESSAGE_BEING_DISPLAYED: the box is up with the script's own text for that key.
                 helpMessageShowingKey:key=>hud.helpShowing()&&shownScript.help.split('#')[0]===key,
                 randomCivilianModel:()=>pedestrians?.scriptCivilianModel(),
                 setScriptPedRange:(ped,range,value)=>{const p=onFoot(ped)??asRider(ped);if(p)(p.ranges??={})[range]=value;},
                 // Fx_c::CreateFx through the browser's own particle manager, which already speaks the native
                 // matrix: three rows of axes and a position, in the script's coordinates.
                 createScriptFx:(name,matrix,ignoreBoundingChecks,hanging)=>hanging
                  ?worldFx.manager?.create(name,fxIdentity(),Float64Array.from(matrix),ignoreBoundingChecks)
                  :worldFx.manager?.create(name,Float64Array.from(matrix),undefined,ignoreBoundingChecks),
                 setScriptFxMatrix:(system,matrix)=>{(system as import('./simulation/fx/NativeFx').NativeFxSystem).setMatrix(Float64Array.from(matrix));},
                 playScriptFx:(system,andKill)=>{const fx=system as import('./simulation/fx/NativeFx').NativeFxSystem;if(andKill)fx.playAndKill();else fx.play();},
                 stopScriptFx:system=>{(system as import('./simulation/fx/NativeFx').NativeFxSystem).stop();},
                 killScriptFx:system=>{(system as import('./simulation/fx/NativeFx').NativeFxSystem).kill();},
                 // The same test CPed::ProcessBuoyancy makes: the point under the water's own level.
                 pointUnderWater:position=>{const level=render.lighting.water.levels?.level(position.x,position.y,position.z);return level!==undefined&&position.z<level;},
                 // CCamera::Restore asks FindPlayerVehicle and the ped's state. The browser's entry sequence is
                 // on foot until the door work begins, which is where the original's ENTER_CAR, CARJACK and
                 // OPEN_DOOR states start, and its exit states run to the ped standing up again.
                 playerCameraState:()=>({
                  inVehicle:!!(worldCar?.occupied||fleet?.occupied||fleet?.occupiedBike||fleet?.occupiedBoat||fleet?.occupiedPlane),
                  enteringCar:(['align','open','pullout','getIn','closeInside','shuffle'] as const).includes(carEntry.phase as never),
                  exitingCar:(['waitSlow','getOut','closeOutside','jumpOut','getUp','draggedOut'] as const).includes(carEntry.phase as never),
                 }),
                 setScriptPedDecisionMaker:(ped,decisionMaker)=>{const p=onFoot(ped)??asRider(ped);if(p)p.decisionMaker=decisionMaker;},
                 setScriptPedNeverTargeted:(ped,enabled)=>{const r=asRider(ped);if(r)r.neverTargeted=enabled;else{const p=onFoot(ped);if(p)p.neverTargeted=enabled;}},
                 clearScriptPedLookAt:ped=>{const p=onFoot(ped);if(p)pedestrians?.clearLookAt(p);},
                 setScriptPedMoney:(ped,money)=>{const p=onFoot(ped);if(p){p.money=money<<16>>16;p.moneyByScript=true;}},
                 takeScriptPedPhotographed:ped=>{const p=onFoot(ped);if(!p?.photographed)return false;p.photographed=false;return true;},
                 scriptVehicleVelocity,
                 addSparks:(o,d,force,amount)=>{worldFx.effects?.sparks([o.x,o.y,o.z],[d.x,d.y,d.z],force,amount,[0,0,0],SPARK.spark2,.4,1);},
                 triggerGunshot:(o,d)=>{worldFx.effects?.gunshot([o.x,o.y,o.z],[d.x,d.y,d.z],true);},
                 doCameraBump:(horizontal,vertical)=>{cameraBump={horizontal,vertical,startMs:gameTimeMs};},
                 attachScriptVehicle:(child,parent,offset,rotation)=>attachVehicle(child as object,parent as object,offset,rotation),
                 attachScriptVehicleToObject:(child,object,offset,rotation)=>attachVehicle(child as object,scriptObjectParent(object),offset,rotation),
                 scriptVehicleAttached:car=>attachedVehicles.has(car as object),
                 // CRope::Update's vehicle scan: the pool's cars and bikes, its last first.
                 ropeVehicleCandidates:(point,radius)=>{
                  const out:import('./simulation/nativeRope').RopeCandidate<unknown>[]=[],list=[...(fleet?.cars??[]),...(fleet?.bikes??[])];
                  for(let i=list.length-1;i>=0;i--){
                   const v=list[i];if(v.disposed)continue;
                   const body=vehicleBodyOf(v);if(!body)continue;
                   const rows=nativeRowsOf(body),p=rows.position;
                   if(Math.hypot(p.x-point.x,p.y-point.y,p.z-point.z)>radius)continue;
                   out.push({entity:v,kind:'vehicle',model:v.modelId,position:p,matrix:{right:rows.right,forward:rows.forward,up:rows.up},top:vehicleBoundsTop(v),
                    vehicleType:ropeVehicleType(v),ridden:ridden(v),winchCanPickUp:!winchRefused.has(v),scorched:!!(v as {wrecked?:boolean}).wrecked});
                  }
                  return out;
                 },
                 ropeVehicleBody:car=>ropeVehicleBody(car as object),
                 scriptVehicleCarriedByRope:(car,carried)=>{const v=car as {carriedByRope?:boolean};if('carriedByRope' in v)v.carriedByRope=carried;},
                 setScriptVehicleWinchCanPickUp:(car,state)=>{if(state)winchRefused.delete(car as object);else winchRefused.add(car as object);},
                 // CObject::ProcessSamSiteBehaviour's target: the player's vehicle unless a car or bike (FindPlayerVehicle's
                 // appearance), else the player himself on the jetpack.
                 samSiteTarget:()=>{
                  const v=fleet?.occupiedPlane??fleet?.occupiedBoat;
                  if(v){const t=v.body.translation();return {x:t.x,y:-t.z,z:t.y};}
                  if(sim.jetPack){const p=sim.player.position;return {x:p.x,y:-p.z,z:p.y};}
                  return undefined;
                 },
                 fireSamRocket:(origin,direction)=>{
                  const target=(fleet?.occupiedPlane??fleet?.occupiedBoat)?.body.handle;
                  weapons.launchHeatSeeker({x:origin.x,y:origin.z,z:-origin.y},{x:direction.x,y:direction.z,z:-direction.y},target);
                 },
                 detachScriptVehicle:(child,x,y,push,turn)=>detachVehicle(child as object,x,y,push,turn),
                 fireScriptHunterGun:(car,matrix,nowMs,timeStep)=>{
                  const body=attachedBody(car);if(!body?.isValid())return;const v=car as {occupied?:boolean;remoteControlled?:boolean;assets?:{collision?:{bounds:{center:number[];radius:number}}};asset?:{collision?:{bounds:{center:number[];radius:number}}}};
                  weapons.fireHunterGun(car as object,body,matrix,nowMs,timeStep,!!(v.occupied||v.remoteControlled),v.assets?.collision?.bounds??v.asset?.collision?.bounds);
                 },
                 scriptVehicleDoorAngle:(car,door)=>isScriptCar(car)?car.doorAngle(door):0,
                 controlScriptVehicleMovingPart:(car,angle)=>{if(isScriptCar(car)||car instanceof WorldPlane)car.controlMovingComponent(angle);},
                 scriptVehicleMovingComponentOffset:car=>isScriptCar(car)||car instanceof WorldPlane?car.movingComponentOffset():0,
                 setScriptVehicleQuaternion:(car,q)=>{
                  const body=attachedBody(car);if(!body||!body.isValid())throw new Error('Vehicle quaternion requires a live body.');
                  const basis=nativeQuaternionBasis(q),rotation=vehicleQuaternionRotation(basis);
                  body.setRotation(rotation,true);if(body.isKinematic())body.setNextKinematicRotation(rotation);
                  (scriptQuaternionMatrices??=new WeakMap()).set(car as object,{basis,rotation:{...body.rotation()}});
                 },
                 scriptVehicleMatrix:car=>{
                  const body=(car as ScriptCar).car.body,q=body.rotation(),p=body.translation(),raw=scriptQuaternionBasisOf(car);
                  if(raw)return {...raw,position:{x:p.x,y:-p.z,z:p.y}};
                  const rotate=(v:{x:number;y:number;z:number})=>{
                   const t={x:2*(q.y*v.z-q.z*v.y),y:2*(q.z*v.x-q.x*v.z),z:2*(q.x*v.y-q.y*v.x)};
                   return {x:v.x+q.w*t.x+q.y*t.z-q.z*t.y,y:v.y+q.w*t.y+q.z*t.x-q.x*t.z,z:v.z+q.w*t.z+q.x*t.y-q.y*t.x};
                  };
                  const native=(v:{x:number;y:number;z:number})=>({x:v.x,y:-v.z,z:v.y});
                  // The body's front is its local -z (as playerVehiclePose reads it), so up = right x forward holds.
                  return {right:native(rotate({x:1,y:0,z:0})),forward:native(rotate({x:0,y:0,z:-1})),
                   up:native(rotate({x:0,y:1,z:0})),position:{x:p.x,y:-p.z,z:p.y}};
                 },
                 setScriptVehicleUpsideDownNotDamaged:(car,state)=>{if('noUpsideDownDamage' in (car as object))(car as ScriptCar).noUpsideDownDamage=state;},
                 scriptObjectAnimLength:(block,name)=>(pedestrians?.scriptAnimation(block,name)??Promise.resolve(undefined)).then(clip=>clip?.duration),
                 scriptEntitiesTouching:(a,b)=>collidersTouch(touchColliders(a),touchColliders(b)),
                 // TestCollision(false) asks at the current pose, even with its own collision disabled.
                 scriptObjectIntersectingWorld:handle=>{
                  const objects=mission!.runtime.game.objects,object=objects.at(handle),body=scriptObjectViews?.bodyOf(handle)?.handle,attachment=object.attachedTo;
                  const vehicle=attachment?.kind==='vehicle'?mission!.vehicles.entity(attachment.handle):undefined;
                  const parent=attachment?.kind==='object'?scriptObjectViews?.bodyOf(attachment.handle)?.handle:
                   attachment?.kind==='ped'?(attachment.handle===1?sim.playerBody.handle:onFoot(mission!.peds.entity(attachment.handle))?.body.handle):
                   vehicle?attachedBody(vehicle)?.handle:undefined;
                  return scriptObjectViews?.intersectsWorld(object,c=>{
                   const other=c.parent()?.handle;
                   if(parent!==undefined&&other===parent)return true;
                   const otherHandle=scriptObjectViews?.objectForCollider(c.handle);
                   if(otherHandle!==undefined){
                    if(!objects.exists(otherHandle))return true;
                    const entity=objects.at(otherHandle);if(!entity.usesCollision)return true;
                    if(objectAttachmentsIgnore(object.handle,attachment,otherHandle,entity.attachedTo))return true;
                   }
                   if(body!==undefined&&other!==undefined){const key=body<other?`${body}:${other}`:`${other}:${body}`;if(sim.ignoredBodyPairs.has(key))return true;}
                   // An adopted map object has no duplicate script body: exclude its original placement itself.
                   if(object.worldPlacement){const [name,index]=object.worldPlacement.split(':'),at=importedScene?.placementInfo(c.handle);
                    if(at&&at.part.name===name&&at.part.placements[Number(index)]===at.placement)return true;}
                   return false;
                  });
                 },
                 removeScriptOilPuddles:(minX,maxX,minY,maxY)=>{scorches.removeOilInArea(minX,maxX,minY,maxY);},
                 // An object's own records: anything within a hair of its collision (the world, a car, a ped).
                 scriptObjectTouchingAnything:handle=>{
                  const body=scriptObjectViews?.bodyOf(handle),radius=scriptObjectViews?.boundsRadius(handle);if(!body||radius===undefined)return false;
                  // The candidates are gathered first and tested after: no physics call is made inside the query's callback.
                  const own=touchColliders({kind:'object',handle}),r=radius+TOUCH_MARGIN,near:import('@dimforge/rapier3d-compat').Collider[]=[];
                  sim.world.collidersWithAabbIntersectingAabb(body.translation(),{x:r,y:r,z:r},other=>{near.push(other);return true;});
                  return collidersTouch(own,near.filter(other=>!other.isSensor()&&other.parent()?.handle!==body.handle));
                 },
                 setScriptVehicleConsideredByPlayer:(car,state)=>{if(car&&typeof car==='object'&&'consideredByPlayer' in car)(car as {consideredByPlayer:boolean}).consideredByPlayer=state;},
                 setScriptBoatAnchored:(car,anchored)=>{if(!(car instanceof WorldBoat))return false;car.setAnchored(anchored);return true;},
                 // Script freeze: hold motion with a Rapier constraint; full native physical flags remain partial.
                 isHeldBicycle:vehicle=>isScriptBike(vehicle)&&BMX_MODELS.has(vehicle.modelId)?vehicle.frozen:undefined,
                 setScriptVehicleFrozen:(car,frozen,preserveVelocity)=>{
                  const body=(car as ScriptCar).car.body;
                  // Every vehicle body keeps Rapier's gravity off (installNativeVehicleBody): the native forces, or the bike's
                  // own step, apply it. Unfreezing used to turn it on, and a car's forces then threw every frame.
                  // Each vehicle's own step enables its body when in range. Freezing holds motion, retaining collision.
                  if('frozen' in (car as object))(car as {frozen:boolean}).frozen=frozen;
                  syncFrozenVehicle(body,frozen,attachedVehicles.has(car as object),preserveVelocity);
                 },
                 // SET_CAR_FORWARD_SPEED (iOS 0x1001e3828): replace move speed along the matrix's forward axis.
                 setScriptVehicleForwardSpeed:(car,forwardSpeed)=>{
                  const body=(car as ScriptCar).car.body;
                  const raw=scriptQuaternionBasisOf(car)?.forward;
                  if(raw)scriptVelocity.set(raw.x*forwardSpeed,raw.z*forwardSpeed,-raw.y*forwardSpeed);
                  else scriptVelocity.set(0,0,-forwardSpeed).applyQuaternion(scriptVehicleRotation.copy(body.rotation()));
                  setScriptVehicleLinearVelocity(body,scriptVelocity);
                  if(car instanceof WorldPlane&&car.helicopter)car.rotorSpeed=HELI_ROTOR_FULL;
                 },
                 // CPed::InflictDamage through the browser's own damage entry, which the ped's proofs answer.
                 playerMouseTargets:ped=>{const p=onFoot(ped);return !!p&&weapons.aiming&&weapons.lock?.handle===p.collider.handle;},
                 damageScriptPed:(ped,amount,damageArmour)=>{
                  const r=asRider(ped),p=r??onFoot(ped);if(!p)return;
                  const result=scriptPedDamage(p.health,p.armour??0,amount,damageArmour);p.armour=result.armour;
                  if(result.health>0)p.health=result.health;
                  else{
                   if(r)scriptRiderDeath(r,gameTimeMs,(file,name)=>pedestrians?.scriptAnimation(file,name)??Promise.resolve(undefined));
                   else pedestrians?.restoreDeadScriptPed(p as import('./simulation/WorldPedestrians').Pedestrian);
                   p.health=0;
                  }
                 },
                 // CCarCtrl::CreateCarForScript through the fleet the browser already drives. The script speaks
                 // native coordinates and degrees clockwise from north; the browser holds renderer coordinates
                 // and the same yaw the player controller uses, which is those degrees in radians plus π.
                 // CVehicleRecording: carrec.img's files streamed on request, and a script car as a playback moves it.
                 carRecordingAssets:carRecordings,suspendForStreaming,
                 carRecordingVehicle:car=>car instanceof WorldTrain?car.recordingVehicle:
                  car&&typeof car==='object'&&'recordingSlot' in car?recordingVehicle(car as RecordedVehicle):undefined,
                 followRecordedCarPath:(car,drive)=>{if(isScriptDrivable(car))scriptCars.followRecordedPath(car,drive);},
                 // CTrain: the fleet's mission trains, from native points.
                 spawnMissionTrain:(type,position,clockwise)=>fleet?fleet.spawnMissionTrain(type,position,clockwise,gameTimeMs):Promise.resolve(undefined),
                 trainCarriageOf:(train,index)=>train instanceof WorldTrain?fleet?.trainFor(findCarriage(train.carriage,index)):undefined,
                 trainCabooseOf:train=>train instanceof WorldTrain?fleet?.trainFor(findCaboose(train.carriage)):undefined,
                 scriptTrainModel:carriage=>carriage instanceof WorldTrain?carriage.modelId:-1,
                 setScriptTrainSpeed:(train,speed)=>{if(train instanceof WorldTrain)setTrainSpeed(train.carriage,speed);},
                 setScriptTrainCruiseSpeed:(train,speed)=>{if(train instanceof WorldTrain)setTrainCruiseSpeed(train.carriage,speed);},
                 setScriptTrainForcedToSlowDown:(train,state)=>{if(train instanceof WorldTrain)train.carriage.forceSlowDown=state;},
                 scriptTrainClockwise:train=>train instanceof WorldTrain&&train.carriage.clockwise,
                 scriptTrainNextStation:train=>train instanceof WorldTrain&&fleet?fleet.trainNextStation(train.carriage):undefined,
                 skipScriptTrainToAllowedStation:(train,allowed)=>train instanceof WorldTrain&&fleet?fleet.skipTrainToAllowedStation(train.carriage,allowed):null,
                 passTime:minutes=>{gameLogicWorld.passTime(minutes);},
                 setScriptTrainPosition:(train,position)=>{if(train instanceof WorldTrain)fleet?.setTrainPosition(train,position);},
                 removeScriptMissionTrain:train=>{if(train instanceof WorldTrain)fleet?.removeMissionTrain(train);},
                 releaseScriptMissionTrain:train=>{if(train instanceof WorldTrain)fleet?.releaseMissionTrain(train);},
                 removeMissionTrains:()=>{fleet?.removeMissionTrains();},
                 releaseMissionTrains:()=>{fleet?.releaseMissionTrains();},
                 removeAllTrains:()=>{fleet?.removeAllTrains();},
                 scriptVehicleIsTrain:car=>car instanceof WorldTrain,
                 // CPathFind's switches over every path loader's areas (the browser's systems each keep their own).
                 switchPathNodes:(area,isOff,isCars,backToOriginal)=>{for(const areas of pathAreaMaps)switchRoadsOffInArea(areas,area,isOff,isCars,backToOriginal);},
                 markRoadNodeAsDontWander:point=>{for(const areas of pathAreaMaps)markRoadNodeAsDontWander(areas,point);},
                 unmarkAllRoadNodesAsDontWander:()=>{for(const areas of pathAreaMaps)unmarkAllRoadNodesAsDontWander(areas);},
                 // The map's props in the streamed window: smashed once ObjectDamage turned the collision off and hid it,
                 // damaged once its damaged model shows.
                 setWorldObjectFlag:(key,flag,state)=>{
                  if(flag==='visibilityAndCollision'){setScriptPlacementVisibility(key,state);return;}
                  if(flag==='collision'){
                   if(state)solidlessPlacements.delete(key);else solidlessPlacements.add(key);
                   importedScene?.setModelPlacementCollision(key,state);
                   return;
                  }
                  if(flag==='drawLast')drawLastPlacements.set(key,state);
                  else if(state)scorchedPlacements.add(key);
                  else scorchedPlacements.delete(key);
                  importedScene?.setModelPlacementMaterialFlag(key,flag,state);
                 },
                 objectSearchPlacements:scriptObjectPlacements,
                 physicalObjectSearchPlacements:(point,radius)=>importedScene?.physicalObjectSearchPlacements(point,radius),
                 worldObjectOfTypeSmashedWithin:(point,radius,model)=>{
                  const scene=importedScene,name=(typeof model==='number'?scriptPickupModels?.byId.get(model)?.model:model)?.toLowerCase();if(!scene||!name)return false;
                  for(const [handle,source] of scene.sources){
                   if(!source.placement||source.modelName.toLowerCase()!==name)continue;
                   const [x,y,z]=source.placement.position;if(Math.hypot(x-point.x,y-point.y,z-point.z)>radius)continue;
                   if(propStates.get(handle)?.destroyed||smashedPlacements.has(placementKey(source.modelName,source.placement.position)))return true;
                  }
                  return false;
                 },
                 closestWorldObjectOfType:(point,radius,model)=>{
                  const scene=importedScene,name=(typeof model==='number'?scriptPickupModels?.byId.get(model)?.model:model)?.toLowerCase();if(!scene||!name)return undefined;
                  let best:{distance:number;smashed:boolean;damaged:boolean;key:string}|undefined;
                  if(burnableMapModels.has(name)){
                   for(const prop of scene.modelPlacementsNear(new Set([name]),point.x,point.y,radius)){
                    const [x,y,z]=prop.position,distance=Math.hypot(x-point.x,y-point.y,z-point.z);
                    if(distance>=radius||best&&distance>=best.distance)continue;
                    const state=mapFireDamage.get(prop.key);
                    best={distance,smashed:!!state?.destroyed,damaged:!!state?.renderDamaged,key:prop.key};
                   }
                   return best;
                  }
                  for(const [handle,source] of scene.sources){
                   if(!source.placement||source.modelName.toLowerCase()!==name)continue;
                   const [x,y,z]=source.placement.position,distance=Math.hypot(x-point.x,y-point.y,z-point.z);
                   if(distance>=radius||best&&distance>=best.distance)continue;
                   const state=propStates.get(handle);
                   best={distance,smashed:!!state?.destroyed||smashedPlacements.has(placementKey(source.modelName,source.placement.position)),damaged:!!state?.renderDamaged,key:placementKey(source.modelName,source.placement.position)};
                  }
                  return best;
                 },
                 scriptVehicleInAirProper:car=>{
                  if(car instanceof WorldTrain)return false;
                  if(car instanceof WorldPlane)return planeInAirProper(car);
                  const body=(car as {car:{body:import('@dimforge/rapier3d-compat').RigidBody}}).car.body;
                  const airborne=isScriptCar(car)?car.audio.contactWheels===0:'airborne' in (car as object)?!!(car as {airborne:boolean}).airborne:false;
                  return airborne&&!touchesBuildingOrVehicle(body);
                 },
                 setPedTypeRelationship:(relationship,pedType,other,on)=>{pedestrians?.setPedTypeRelationship(relationship,pedType,other,on);},
                 pedTypeRelationshipSet:(relationship,pedType,other)=>!!pedestrians?.pedTypeRelationshipSet(relationship,pedType,other),
                 maxGroupMembers:playerMaxGroupMembers,
                 pedWeaponInSlot:(ped,slot)=>{
                  const inv=weapons.inventory,model=(type:number)=>inv.info(type)?.models[0]??-1;
                  if(ped===undefined){
                   const type=[...inv.owned].find(id=>id!==0&&inv.slotOf(id)===slot&&((inv.ammo.get(id)?.clip??0)+(inv.ammo.get(id)?.reserve??0)>0||!weaponById(id)?.reload));
                   if(type===undefined)return {type:0,ammo:0,model:model(0)};
                   const a=inv.ammo.get(type)!;return {type,ammo:a.clip+a.reserve,model:model(type)};
                  }
                  // A script ped holds the one weapon it was given.
                  const held=onFoot(ped),type=held?.weaponType;
                  return type!==undefined&&inv.slotOf(type)===slot?{type,ammo:held?.totalAmmo??0,model:model(type)}:{type:0,ammo:0,model:model(0)};
                 },
                 assignEntryExit:(x,y,radius,player)=>{
                   const used=entryExits?.assignDoor(x,y,radius,player),area=used?.destination?.area??0;
                   if(player){playerAreaCode=area;spawnPointSky(used?.destination??{skyColor:0});}
                   return {door:used?.door,area};
                 },
                 playerEntryExit:()=>entryExits?.enteredBy,
                 scriptVehicleMass:car=>(car as {assets?:{handling?:{values?:{mass?:number}}}}).assets?.handling?.values?.mass??0,
                 setScriptVehicleLightsFlag:(car,on)=>{if(car&&typeof car==='object'&&'lightsFlag' in car)(car as ScriptCar).lightsFlag=on;},
                 setScriptVehicleOverrideLights:(car,lights)=>{if(car&&typeof car==='object'&&'overrideLights' in car)(car as ScriptCar).overrideLights=lights&3;},
                 // CEntity::m_bUsesCollision: with it off nothing collides with the car, the ground included.
                 setScriptVehicleUsesCollision:(car,state)=>{
                  const body=car instanceof WorldTrain?car.body:(car as ScriptCar|undefined)?.car?.body;if(!body)return;
                  for(let i=0;i<body.numColliders();i++)body.collider(i).setEnabled(state);
                 },
                 spawnScriptVehicle:async(model,position,heading,takeComponents,takePlate)=>{
                  if(!fleet||typeof model!=='number')return undefined;
                  // A script with no pending text at CREATE_CAR keeps its default plate even if another write arrives while loading.
                  return await fleet.spawnScriptVehicle(model,{x:position.x,y:position.z,z:-position.y},scriptCarRotation(heading),takeComponents,takePlate??null).catch(()=>undefined);
                 },
                 // The script's (x, y, z) is the renderer's (x, z, -y), the player's feet on z. In a car, the car goes with
                 // him, its centre of mass GetDistanceFromCentreOfMassToBaseOfModel above the point.
                 setPlayerAmmo:(weapon,ammo)=>{weapons.inventory.setTotalAmmo(weapon,ammo);},
                 // ENSURE_PLAYER_HAS_DRIVE_BY_WEAPON: nothing on foot; the SMG slot's weapon is topped up to `ammo`, or, empty, a
                 // Micro-SMG is given, the current weapon saved for the exit, and the SMG taken up.
                 ensurePlayerHasDriveByWeapon:ammo=>{
                  const inv=weapons.inventory;if(!(worldCar?.occupied||fleet?.occupied||fleet?.occupiedBike||fleet?.occupiedBoat||fleet?.occupiedPlane||playerPassenger))return;
                  const smg=[28,29,32].find(id=>inv.owned.has(id));
                  if(smg!==undefined){const a=inv.ammo.get(smg);if(!a||a.clip+a.reserve<ammo)inv.setTotalAmmo(smg,ammo);return;}
                  inv.give(28,ammo);driverSavedWeapon??=inv.selected;inv.select(28);void weaponView.equip(28);
                 },
                 addPlayerAmmo:(weapon,ammo)=>{weapons.inventory.grantAmmo(weapon,ammo);},
                 hidePlayerWeapon:hidden=>{playerWeaponHiddenByScript=hidden;},
                 clearPlayerLookAt:()=>{pedestrians?.clearPlayerLookAt();},
                 setPlayerVisible:visible=>{render.scriptPlayerHidden=!visible;},
                 setPlayerStayInSamePlace:stay=>{playerTasks.stayInSamePlace=stay;},
                 setPlayerRelationship:(relationship,pedType)=>{pedestrians?.playerAcquaintance.setAs(relationship,1<<pedType);},
                 clearPlayerRelationship:(relationship,pedType)=>{pedestrians?.playerAcquaintance.clearAs(relationship,1<<pedType);},
                 clearPlayerRelationships:relationship=>{pedestrians?.playerAcquaintance.clear(relationship);},
                 damagePlayer:(amount,damageArmour)=>{sim.damagePlayerFromScript(amount,damageArmour);},
                 setPlayerFrozen:frozen=>{sim.playerFrozen=frozen;},
                 playerInWater:()=>sim.player.swimming,
                 playerInAir:()=>!sim.player.grounded&&!sim.player.swimming,
                 playerIsPlayingAnim:animation=>(render.nativeCharacter?.reactionName??'').toLowerCase()===animation.toLowerCase(),
                 // The player's m_nAreaCode: the browser draws him wherever the camera is, so it is kept, not acted on.
                 // SetCharAreaVisible on the player to the normal world: the door stack is emptied (CEntryExitManager's
                 // ms_entryExitStackPosn = 0) and CTimeCycle::StopExtraColour(0).
                 setPlayerArea:area=>{playerAreaCode=area;if(area===0){entryExits?.clearStack();localLighting.stopExtraColour(false);}},
                 setPlayerProofs:proofs=>{sim.playerProofs={...proofs};},
                 usePedMobilePhone:(ped,start)=>{if(ped==='player'||onFoot(ped))phoneFor(ped).use(start);if(ped==='player'&&!start)playerTasks.stopPhone(playerTaskBody());},
                 explodeScriptPedHead:ped=>{const p=onFoot(ped);if(!p)return;const q=p.actor.player.position;
                  pedestrians?.damageCollider(p.collider.handle,1000,{x:0,z:1},'bullet',{weapon:34,point:{x:q.x,y:q.y+1.6,z:q.z},noSource:true});},
                 // USE_DETONATOR: CWorld::UseDetonator for the player (his satchels and sticky car bombs).
                 useDetonator:()=>weapons.useDetonator(),
                 // CREATE_RANDOM_CAR_FOR_CAR_PARK: the script's point in renderer axes, its heading as CREATE_CAR's.
                 createRandomCarForCarPark:(x,y,z,heading)=>{void fleet?.spawnCarParkCar({x,y:z,z:-y},scriptCarRotation(heading));},
                 clearVehiclesInBox:(min,max)=>{fleet?.clearCarsInBox({x:min.x,y:min.z,z:-min.y},{x:max.x,y:max.z,z:-max.y});},
                 clearPedsInBox:(min,max)=>{pedestrians?.clearPedsInBox({x:min.x,y:min.z,z:-min.y},{x:max.x,y:max.z,z:-max.y});},
                 // CTheScripts::CleanUpThisVehicle: unlocked, no longer a mission car, and off its script mission.
                 releaseScriptVehicle:car=>{
                  const c=car as ScriptCar;if(c.disposed)return;c.missionCar=false;
                  const drive=scriptCars.mission(c);
                  if(drive!==undefined&&(drive!=='recordedPath'||c.recordingSlot<0)){scriptCars.forget(c);c.autopilot=undefined;}
                 },
                 teleportPlayer:position=>{
                  const x=position.x,z=-position.y,y=position.z,seated=seatedScriptVehicle();
                  if(seated){
                   const {body,lift}=seated;
                   const point={x,y:y+lift,z};
                   body.setTranslation(point,true);if(body.isKinematic())body.setNextKinematicTranslation(point);
                   body.setLinvel({x:0,y:0,z:0},true);body.setAngvel({x:0,y:0,z:0},true);
                   // The script can delete the occupied vehicle before another physics step (ZERO4's frozen BMX).
                   // Its passenger position and the streaming destination must already name the teleported vehicle.
                   sim.player.position={...point};sim.player.previous={...point};
                  }else{
                   carEntry.cancel();sim.flushPlayerTasks();
                   sim.pendingPedPlacement=position.recoverFromOverlap?'origin':'feet';
                   sim.placePlayerFeet(x,y,z);sim.player.speed=0;sim.player.verticalSpeed=0;sim.player.jumpMomentum={x:0,z:0};
                   sim.player.grounded=false;
                  }
                  requestScriptTeleportTerrain(position.groundPending);
                  return true;
                 },
                 // CTaskSimpleCarSetPedInAsPassenger for the player: SA's seat 0 is the front right, 1 and 2 the rear; -1 the
                 // first free one.
                 warpPlayerIntoCarAsPassenger:warpPlayerPassenger,
                 warpPlayerIntoCar:car=>{
                  const target=car as ScriptCar|WorldPlane|WorldBoat|import('./simulation/WorldBike').WorldBike;
                  if(target.disposed)return false;
                  const roadCar=isScriptCar(target);
                  if(!roadCar&&typeof target.finishEnter!=='function')return false;
                  if(target.occupied)return true;
                  // CTaskSimpleCarSetPedInAsDriver on a player seated in another car: he leaves that one where he sits
                  // (as WARP_CHAR_FROM_CAR_TO_COORD sets him out) and is put in this one.
                  const seatedIn=worldCar?.occupied?worldCar:fleet?.occupied??fleet?.occupiedBike??fleet?.occupiedBoat??fleet?.occupiedPlane;
                  carEntry.cancel();bikeApproach=undefined;bikeMount.abandon();
                  if(seatedIn){
                   const at={...sim.player.position};
                   if(isScriptCar(seatedIn))seatedIn.setPedOut(at);else seatedIn.finishExit(at);
                  }else if(playerPassenger)leavePassengerSeat(true);
                  if(roadCar)carEntry.warpIn(target);
                  else{target.finishEnter();if('mountTimer' in target)target.mountTimer=0;}
                  return true;
                 },
                 warpPlayerFromCarToCoord:position=>{
                  const car=worldCar?.occupied?worldCar:fleet?.occupied,x=position.x,z=-position.y,y=position.z;
                  if(driverWeaponLocked)driverWarpedOut=true;
                  if(playerPassenger){const ride=playerPassenger;playerPassenger=undefined;ride.car.setPlayerOutAsPassenger({x,y,z});}
                  else if(car){carEntry.cancel();car.setPedOut({x,y,z});}
                  // CTaskSimpleCarSetPedOut and the teleport take him off a bike, boat or aircraft as off a car (a script
                  // ending a ride warps CJ off his BMX).
                  else if(fleet?.occupiedBike||fleet?.occupiedBoat||fleet?.occupiedPlane){
                   const ride=fleet.occupiedBike??fleet.occupiedBoat??fleet.occupiedPlane;bikeMount.abandon();
                   ride?.finishExit({x,y,z});sim.flushPlayerTasks();
                  }
                  else{
                   sim.flushPlayerTasks();sim.placePlayerFeet(x,y,z);
                  }
                  sim.player.grounded=false;
                  requestScriptTeleportTerrain(position.groundPending);
                  return true;
                 },
                 placeScriptVehicle:(car,position,heading,headingOnly)=>{
                  // Trains project their new position onto their current track.
                  if(car instanceof WorldTrain){fleet?.setTrainPosition(car,position);return;}
                  const target=car as ScriptCar;if(target.disposed)return;
                  const yaw=scriptCarRotation(heading),body=target.car.body;
                  if(!headingOnly)target.settleSpawnGround=undefined;
                  // A bike places itself: one at rest is put there without waking (its physics stay skipped).
                  if(isScriptBike(car))car.place({x:position.x,y:position.z,z:-position.y},{x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)});
                  else{
                   body.setTranslation({x:position.x,y:position.z,z:-position.y},true);
                   body.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},true);
                   body.setLinvel({x:0,y:0,z:0},true);body.setAngvel({x:0,y:0,z:0},true);
                  }
                  if(body.bodyType()===RAPIER.RigidBodyType.KinematicPositionBased){
                   body.setNextKinematicTranslation(body.translation());body.setNextKinematicRotation(body.rotation());
                  }
                  // A car set down where the world's collision is not streamed in yet (INTRO2 puts Sweet's car back
                  // outside the pizza place before its LOAD_SCENE; a job's car sent across the city) stands static until
                  // the collision is under it, as the game's synchronous scene load would have it, with CJ in it or
                  // not; with the ground there it goes on at once.
                  const pending=position.ground;
                  if(pending&&(isScriptDrivable(car)||car instanceof WorldPlane||car instanceof WorldBoat)){
                   const rejoin=pending.rejoinRoads&&isScriptDrivable(car)?()=>scriptCars.rejoinRoads(car):undefined;
                   fleet?.deferScriptVehicleGround(car,pending.baseOffset,pending.lookup,rejoin);
                  }else if(!target.settleSpawnGround&&isScriptCar(car))car.waitForCollision(false,true);
                  // CJ in it is where it is (a ped in a car is at the car): the terrain hold looks at his position, which
                  // otherwise followed the car only on the next stepped frame, and that step ran the car over a spot
                  // whose window had not been asked for yet.
                  if(target.occupied||playerPassenger?.car===car){
                   const p=body.translation();sim.player.previous={x:p.x,y:p.y,z:p.z};sim.player.position={x:p.x,y:p.y,z:p.z};
                   if(!headingOnly&&(pending||follower?.covers(p)===false||mission?.runtime.game.currentArea!==importedScene?.area))
                    requestScriptTeleportTerrain();
                  }
                 },
                 scriptVehiclePosition:car=>{const p=(car as ScriptCar).car.body.translation();return {x:p.x,y:-p.z,z:p.y};},
                 // A car's, bike's, boat's or plane's collision bounds, or a train carriage's (its own asset).
                 swapWorldBuildingModel,
                 scriptVehicleBounds:car=>{const v=car as {assets?:{collision?:{bounds:{min:number[];max:number[]}}};asset?:{collision?:{bounds:{min:number[];max:number[]}}};collisionBounds?:{min:number[];max:number[]}},b=v.assets?.collision?.bounds??v.asset?.collision?.bounds??v.collisionBounds;if(!b)return undefined;return {min:{x:b.min[0],y:b.min[1],z:b.min[2]},max:{x:b.max[0],y:b.max[1],z:b.max[2]}};},
                 scriptVehicleBoxTop:car=>{const v=car as {nativeBody?:{boundsMax:{z:number}};collisionBounds?:{max:number[]};assets?:{collision?:{bounds:{max:number[]}}};asset?:{collision?:{bounds:{max:number[]}}}};
                  return v.nativeBody?.boundsMax.z??v.collisionBounds?.max[2]??v.assets?.collision?.bounds.max[2]??v.asset?.collision?.bounds.max[2]??0;},
                 scriptVehicleHeading:car=>{const degrees=((car as ScriptCar).heading()-Math.PI)*180/Math.PI;return ((degrees%360)+360)%360;},
                 scriptVehicleAlive:car=>!(car as ScriptCar).disposed,
                 // CVehicle's destructor flags its driver (FlagToDestroyWhenNextProcessed): the player, whom it does not
                 // destroy, is out of the car and left where he sat, as a passenger is; one hanging from it is let go.
                 removeScriptVehicle:car=>{if(playerPassenger?.car===car)leavePassengerSeat(true);
                  if(playerAttached?.car===car)detachPlayer();
                  if(carEntry.car===car&&!carEntry.seated)carEntry.cancel();
                  if(bikeMount.bike===car&&bikeMount.active&&!(car as {occupied?:boolean}).occupied)bikeMount.abandon();
                  const seated=car as {occupied?:boolean;setPedOut?:(foot:{x:number;y:number;z:number})=>void;finishExit?:(foot?:{x:number;y:number;z:number})=>void};
                  if(seated.occupied){const at={...sim.player.position};carEntry.cancel();bikeApproach=undefined;bikeMount.abandon();if(seated.setPedOut)seated.setPedOut(at);else seated.finishExit?.(at);}if(isScriptDrivable(car)||car instanceof WorldTrain||car instanceof WorldPlane||car instanceof WorldBoat)fleet?.removeVehicle(car);},
                 // CVehicle::m_fHealth, and GET_CAR_SPEED's m_vecMoveSpeed magnitude times fifty, which for a
                 // body the browser moves in units a second is the magnitude itself.
                 playerVehicleEntity:()=>worldCar?.occupied?worldCar:fleet?.occupied??playerPassenger?.car??fleet?.occupiedBike??fleet?.occupiedBoat??fleet?.occupiedPlane,
                 // GET_RANDOM_CAR_OF_TYPE_IN_AREA's pool walk: cars and bikes, newest first, as CanBeDeleted allows (no
                 // mission vehicle, none the player is getting into or out of), inside the area across the ground.
                 flamethrowerShots:()=>weapons.shots.filter(shot=>shot.weapon===37&&shot.remaining>0).map(shot=>({x:shot.origin.x,y:-shot.origin.z,z:shot.origin.y})),
                 randomCarOfTypeInArea:(x1,y1,x2,y2,model,lawEnforcers)=>{
                  const [minX,maxX]=x1>x2?[x2,x1]:[x1,x2],[minY,maxY]=y1>y2?[y2,y1]:[y1,y2];
                  const vehicles=[...(fleet?.cars??[]),...(fleet?.bikes??[])].reverse();
                  for(const v of vehicles){
                   if(v.disposed||v.missionCar||carEntry.active&&carEntry.car===v)continue;
                   if(model>=0&&v.modelId!==model||!lawEnforcers&&LAW_ENFORCEMENT_MODELS.has(v.modelId))continue;
                   const t=v.car.body.translation();
                   if(t.x>=minX&&t.x<=maxX&&-t.z>=minY&&-t.z<=maxY)return {entity:v,model:v.modelId};
                  }
                  return undefined;
                 },
                 randomCarOfTypeInAngledArea:(inside,model)=>{
                  const vehicles=[...(fleet?.cars??[]),...(fleet?.bikes??[])].reverse();
                  for(const v of vehicles){
                   // CanBeDeleted: not a mission vehicle, nor the one the player drives or is getting into.
                   if(v.disposed||v.missionCar||v.occupied||carEntry.active&&carEntry.car===v||model>=0&&v.modelId!==model)continue;
                   const t=v.car.body.translation();if(inside({x:t.x,y:-t.z}))return {entity:v,model:v.modelId};
                  }
                  return undefined;
                 },
                 nearestCarInSphere:(x,y,z,radius,model)=>{
                  let best:{entity:unknown;model:number}|undefined,bestDistance=Infinity;
                  for(const v of [...(fleet?.cars??[]),...(fleet?.bikes??[])].reverse()){
                   if(v.disposed||v.missionCar||carEntry.active&&carEntry.car===v)continue;
                   if(model>=0&&v.modelId!==model||LAW_ENFORCEMENT_MODELS.has(v.modelId))continue;
                   const t=v.car.body.translation(),d=Math.hypot(t.x-x,-t.z-y,t.y-z);
                   if(d<radius&&d<bestDistance){best={entity:v,model:v.modelId};bestDistance=d;}
                  }
                  return best;
                 },
                 playerVehiclePose:()=>{
                  const car=worldCar?.occupied?worldCar:fleet?.occupied??playerPassenger?.car;
                  const other=fleet?.occupiedBike??fleet?.occupiedBoat??fleet?.occupiedPlane,body=car?car.car.body:other?.body;
                  if(!body)return undefined;
                  const r=body.rotation(),q=new Quaternion(r.x,r.y,r.z,r.w),t=body.translation(),axis=(x:number,y:number,z:number)=>{const v=new Vector3(x,y,z).applyQuaternion(q);return {x:v.x,y:-v.z,z:v.y};};
                  const raw=scriptQuaternionBasisOf(car??other),forward=raw?.forward??axis(0,0,-1),heading=Math.atan2(-forward.x,forward.y)*180/Math.PI;
                  return {position:{x:t.x,y:-t.z,z:t.y},right:raw?.right??axis(1,0,0),forward,up:raw?.up??axis(0,1,0),heading:(heading%360+360)%360};
                 },
                 scriptVehicleHealth:car=>(car as ScriptCar).health,
                 setScriptVehicleHealth:(car,health)=>{(car as ScriptCar).health=health;},
                 scriptVehicleSpeed,
                 // CTheScripts::IsVehicleStopped: a time step's hundredth of a unit a frame, which at the
                 // original's own step is a fiftieth of a unit a second.
                 scriptVehicleStopped,
                 scriptVehicleOnFire:car=>(car as ScriptCar).onFire,
                 scriptVehicleInWater:car=>!!(car as {inWater?:boolean}).inWater,
                 waterLevelAt:(x,y,waves)=>{const levels=render.lighting.water.levels;return waves?levels?.level(x,y,0):levels?.levelNoWaves(x,y,0);},
                 scriptVehicleOnScreen:car=>{
                  const body=attachedBody(car);if(!body?.isValid())return false;
                  type Collision=Pick<import('./assets/col').ColModel,'bounds'>;
                  const v=car as {assets?:{collision?:Collision};asset?:{collision?:Collision}};
                  const bounds=(v.assets?.collision??v.asset?.collision)?.bounds,p=body.translation();
                  if(!bounds)return !populationOutsideView(render.camera,p,2);
                  // CEntity::GetIsOnScreen tests the model's collision sphere in world coordinates (PC 0x534540).
                  const [x,y,z]=bounds.center;
                  vehicleScreenCenter.set(x,z,-y).applyQuaternion(vehicleScreenRotation.copy(body.rotation())).add(p);
                  return !populationOutsideView(render.camera,vehicleScreenCenter,bounds.radius);
                 },
                 explodeScriptVehicle:car=>{(car as {blowUp?:()=>void}).blowUp?.();},
                 explodeScriptVehicleInCutscene:(car,o)=>{if(isScriptCar(car))car.blowUpInCutscene(o);else (car as {blowUp?:()=>void}).blowUp?.();},
                 fixScriptVehicle:car=>{if(isScriptCar(car))car.fix();else (car as {health:number}).health=1000;},
                 setScriptVehicleVisible:(entity,visible)=>{
                  const vehicle=entity as VehicleVisibility;
                  vehicle.scriptVisible=visible;showVehicleForArea(vehicle,render.lighting.area);
                 },
                 setScriptVehicleArea:(entity,area)=>{
                  const vehicle=entity as VehicleVisibility;
                  vehicle.areaCode=area;showVehicleForArea(vehicle,render.lighting.area);
                 },
                 setScriptVehicleProofs:(car,proofs)=>{(car as ScriptCar).proofs={...proofs};},
                 setScriptVehicleCanBeDamaged:(car,canBeDamaged)=>{(car as ScriptCar).canBeDamaged=canBeDamaged;},
                 setScriptVehicleDoorLock:(car,locked)=>{(car as ScriptCar).locked=locked;},
                 setScriptVehicleSiren:(car,on)=>{(car as ScriptCar).siren=on;},
                 openScriptVehicleDoor:(car,door,ratio)=>{(car as Partial<ScriptCar>).openDoor?.(door,ratio);},
                 cutsceneSkipPressed:()=>cutsceneSkipNow,
                 scriptVehicleAutopilotFields:car=>(isScriptDrivable(car)?scriptCars.autopilotSettings(car):(car as Partial<ScriptCar>).autopilotFields)??{},
                 scriptVehicleMaxFlatVelocity:car=>{
                  if(isScriptCar(car)||isScriptBike(car))return car.assets.handling.maxFlatVelocity;
                  if(car instanceof WorldBoat||car instanceof WorldPlane||car instanceof WorldTrain)return car.maxFlatVelocity;
                  return undefined;
                 },
                 setScriptVehicleStrong:(car,strong)=>{const c=car as Partial<ScriptCar>;if(c.takeLessDamage!==undefined)c.takeLessDamage=strong;},
                 scriptVehicleWheelsOnGround:car=>(car as Partial<ScriptCar>).wheelsOnGround??0,
                 rollOutScriptPed:(ped,velocity,clip)=>{const p=onFoot(ped);if(p)pedestrians?.rollOut(p,velocity,clip);},
                 scriptVehicleStill,
                 animateScriptOccupantExit,
                 animateScriptOccupantShuffle,reseatScriptOccupant,
                 scriptVehicleHasHydraulics:car=>!!(car as Partial<ScriptCar>).hydraulics,
                 setScriptVehicleHydraulicLevels:(car,wheels)=>{if(!isScriptCar(car)||!car.hydraulics)return false;car.setScriptHydraulics(wheels);return true;},
                 setScriptVehicleHydraulics:(car,fitted)=>{const c=car as Partial<ScriptCar>;if(fitted)c.fitHydraulics?.();else c.removeHydraulics?.();},
                 scriptVehicleHandlingFlags:car=>(car as Partial<ScriptCar>).handlingFlags??0,
                 scriptVehicleModelFlags:car=>(car as Partial<ScriptCar>).modelFlags??0,
                 vehicleUpgradeTables:()=>fleet?.upgradeTables(),
                 setScriptVehicleUpgradeRequired:(model,required)=>{
                  if(!fleet){if(required)throw new ScmEntityPending('the vehicle upgrade catalog');return;}
                  fleet.setUpgradeRequired(model,required);
                 },
                 scriptVehicleUpgradeLoaded:model=>fleet?.upgradeLoaded(model)??false,
                 fitVehicleUpgrade:(car,model)=>fitVehicleUpgrade(car,model),
                 scriptVehicleUpgradeInSlot:(car,slot)=>(car as Partial<ScriptCar>).upgrades?.get(slot)??-1,
                 removeVehicleUpgrade:(car,model)=>{
                  if(!isScriptCar(car))return;
                  const place=fleet?.upgradeTables()?.upgradePlace(model);
                  if(!place)return;
                  const fitted=car.upgrades.get(vehicleModSlot(place));
                  if(fitted===undefined)return;
                  car.removeUpgrade(fitted,upgradeKind(place));fleet?.removeUpgradePart(car,fitted);
                 },
                 isValidModForPlayerVehicle:model=>{const v=fleet?.occupied??fleet?.occupiedBike,tables=fleet?.upgradeTables();return !!v&&!!tables&&tables.isValidMod(model,v.modelId);},
                 fitPlayerVehicleUpgrade:model=>{const v=fleet?.occupied??fleet?.occupiedBike;if(v)fitVehicleUpgrade(v,model);},
                 // CShopping::StoreVehicleMods and RestoreVehicleMods: the player's vehicle's upgrades, each one taken off and
                 // the stored ones put back. (The wheels', bumpers', bonnet's and boot's damage the original also keeps is not
                 // put back here.)
                 storePlayerVehicleMods:()=>{const v=fleet?.occupied;storedVehicleMods=v?[...v.upgrades.values()]:[];},
                 restorePlayerVehicleMods:()=>{
                  const v=fleet?.occupied;if(!v)return;const tables=fleet?.upgradeTables();
                  for(const model of [...v.upgrades.values()]){v.removeUpgrade(model,upgradeKind(tables?.upgradePlace(model)));fleet?.removeUpgradePart(v,model);}
                  for(const model of storedVehicleMods)fitVehicleUpgrade(v,model);
                 },
                 playerGoOnParole:()=>{law.native.goOnParole();},
                 scriptVehiclePaintjob:car=>(car as Partial<ScriptCar>).paintjob??-1,
                 giveScriptVehiclePaintjob:(car,index)=>{if(isScriptCar(car))fleet?.setRemap(car,index);},
                 setScriptVehicleDirtLevel:(car,level)=>{const c=car as Partial<ScriptCar>;if(c.dirtLevel!==undefined)c.dirtLevel=level;},
                 playerUsingJetpack:()=>!!sim.jetPack,
                 setDeathPenalties:apply=>{gameLogic.penaltyForDeathApplies=apply;},
                 beatTracks:sound.beatTracks,
                 // CAudioEngine::PreloadBeatTrack: the radio, else the ambience track, gives the stream up to the track.
                 trackAudio:{stopForTrack:()=>{if(!sound.nativeEngine?.stopRadioForTrack())ambience.stopNow(gameTimeMs);},radioAfterTrack:kept=>{sound.nativeEngine?.restartRadioAfterTrack(kept);},
                  holdAmbience:()=>{ambienceHeldUntil=performance.now()+30000;}},
                 scriptSpeech:{load:(sample,slot,signal)=>sound.loadSpeech(sample,slot,signal),play:(slot,sample)=>sound.startMissionVoice(slot,sample),stop:slot=>{sound.stopSpeech(slot);},lengthMs:(sample,slot)=>sound.speechLengthMs(sample,slot)},
                 loadMissionBank:(index,bank,signal)=>sound.loadMissionBank(index,bank,signal),clearMissionBank:index=>sound.clearMissionBank(index),
                 garageDoorSound:(garage,event,position)=>sound.garageDoorEvent(garage,event,position),
                 setArrestPenalties:apply=>{gameLogic.penaltyForArrestApplies=apply;},
                 // The script's (x, y, z) is the renderer's (x, z, -y).
                 driveScriptVehicleTo:(car,goal,o)=>{if(isScriptDrivable(car))scriptCars.gotoCoords(car,{x:goal.x,y:goal.z,z:-goal.y},o);},
                 startScriptVehicleCoordinateTask:(car,goal,o,driver)=>{
                  if(isScriptDrivable(car))return scriptCars.startCoordinateTask(car,{x:goal.x,y:goal.z,z:-goal.y},{
                   ...o,targetBlocked:goal=>{const rider=asRider(driver());if(!rider)return false;const ref=driveScanRefs.get(rider);return !!ref?.scan?.blocked(ref,car,toNative(goal));},
                  });
                 },
                 setScriptVehicleStraightLineDistance:(car,distance)=>{if(isScriptDrivable(car))scriptCars.setStraightLineDistance(car,distance);},
                 stopScriptVehicle:(car,endTask)=>{if(isScriptDrivable(car)){if(endTask)scriptCars.cancelCarTask(car);else scriptCars.clear(car);}},
                 scriptVehicleTempAction:(car,action,seconds)=>{if(isScriptDrivable(car))return scriptCars.tempAction(car,action,seconds);},
                 scriptVehicleWander:(car,o)=>{if(isScriptDrivable(car))scriptCars.wander(car,o);},
                 scriptVehicleCarMission:(car,o)=>{
                  const target=o.target;
                  if(!isScriptDrivable(car)||target!==undefined&&!isScriptDrivable(target))return false;
                  return scriptCars.carMission(car,{mission:o.mission,target,cruise:o.cruise,style:o.style});
                 },
                 scriptVehicleFollowCar:(car,leader,distance)=>{
                  const target=leader as ScriptVehicleTarget|undefined;
                  if(!isScriptDrivable(car)||target!==undefined&&!target.car?.body)return false;
                  scriptCars.followCar(car,target,distance);return true;
                 },
                 scriptVehicleEscortCar:(car,leader,side)=>{
                  if(!isScriptDrivable(car)||leader!==undefined&&!isScriptDrivable(leader))return false;
                  scriptCars.escortCar(car,leader,side);return true;
                 },
                 scriptVehicleSeatDoor:scriptVehicleExitPosition,
                 setScriptVehicleCanBeVisiblyDamaged:(car,state)=>{(car as ScriptCar).canBeVisiblyDamaged=state;},
                 setTimeScale:scale=>{gameplayTimeScale=scale;},
                 // CWeather::SetWeatherToAppropriateTypeNow: the player's region's first list entry, the forcing released.
                 setWeatherToAppropriateTypeNow:()=>{weather.setAppropriateNow(sim.player.position.x,-sim.player.position.z);},
                 // The one ped the browser holds. CTheScripts::IsPedStopped asks a vehicle whether its moving
                 // speed is under a step's worth, and a ped on foot whether it is standing in place, on the
                 // ground and not shifting; the browser's own speed and grounded flag answer both.
                 playerPed:()=>{
                  const car=worldCar?.occupied?worldCar:fleet?.occupied??playerPassenger?.car;
                  const vehicle=car??fleet?.occupiedBike??fleet?.occupiedBoat??fleet?.occupiedPlane;
                  // CVehicle::GetVehicleAppearance follows handling flags, including the helicopter/plane distinction.
                  const appearance=vehicle?nativeVehicleAppearance(vehicle.modelFlags):0;
                  return {
                   get matrix(){return vehicle?seatedPedMatrix(vehicle,playerPassenger?playerPassenger.seat-1:'driver'):undefined;},
                   // GET_CHAR_COORDINATES selects the vehicle in a seat; on foot it selects the ped origin,
                   // a unit above the feet (GetDistanceFromCentreOfMassToBaseOfModel).
                   position:{x:sim.player.position.x,y:-sim.player.position.z,z:sim.player.position.y+(vehicle?0:PED_ORIGIN_HEIGHT)},
                   vehicle:vehicle?{appearance,train:false,model:vehicle.modelId,passenger:!!playerPassenger&&car===playerPassenger.car,passengerSeat:playerPassenger?playerPassenger.seat-1:undefined,
                    inAirProper:()=>vehicle instanceof WorldPlane?planeInAirProper(vehicle):!(isScriptCar(car)?car.audio.contactWheels>0:'airborne' in vehicle&&!(vehicle as {airborne:boolean}).airborne)&&!touchesBuildingOrVehicle(car?car.car.body:(vehicle as {body:import('@dimforge/rapier3d-compat').RigidBody}).body)}:undefined,
                   // Query physics only for motion commands. A seat change or a script warp
                   // can move the player proxy many metres without changing the vehicle speed.
                   get stopped(){return vehicle?scriptVehicleStopped(vehicle):sim.player.grounded&&sim.player.speed<.01&&
                    !sim.playerInAir&&!sim.fallLanding&&!sim.knockdown&&!render.nativeCharacter?.jumping&&!render.nativeCharacter?.stoppingRun;},
                   get moveSpeed(){return vehicle?scriptVehicleSpeed(vehicle):Math.hypot(sim.player.speed,sim.player.verticalSpeed);},
                   get groundSpeed(){if(!vehicle)return sim.player.speed;const v=scriptVehicleMotion(vehicle);return Math.hypot(v.x,v.z);},
                   health:sim.player.health,dead:sim.player.health<=0,
                   heading:((((sim.player.heading-Math.PI)*180/Math.PI)%360)+360)%360,
                   areaCode:playerAreaCode,
                   // The inventory holds one of each weapon the player has picked up, and the catalog says
                   // which of them are melee. A weapon with no ammo counts while he holds it if it is used without
                   // any (CWeapon::HasWeaponAmmoToBeUsed: the fists' and the melee slots', and the parachute, which
                   // MAIN starts player_parachute for).
                   // Read only by the weapon commands: worked out when one asks, not each of the dozens of times a
                   // frame the scripts ask where the player is (two copies of the ammo table a time, a phone's
                   // garbage collector's busiest caller).
                   get weapons(){return {
                    carried:[...weapons.inventory.ammo].filter(([id,ammo])=>id===0||ammo.clip>0||ammo.reserve>0||weapons.inventory.owned.has(id)&&weaponUsedWithoutAmmo(id)).map(([id])=>id),
                    active:{type:weapons.inventory.selected,melee:weapons.inventory.weapon.kind==='melee'},
                    ammo:Object.fromEntries([...weapons.inventory.ammo].map(([id,a])=>[id,a.clip+a.reserve])),
                   };},
                   shooting:input.down('MouseFire')||input.down('ControlLeft')||input.down('ControlRight'),
                   // The ped model's sphere stays at the ped origin, including when a script takes the camera.
                   get onScreen(){
                    const origin=vehicle&&seatedPedMatrix(vehicle,playerPassenger?playerPassenger.seat-1:'driver')?.position;
                    if(origin)return pedOriginOnScreen({x:origin.x,y:origin.z,z:-origin.y});
                    const feet=sim.player.position;
                    return pedOriginOnScreen({x:feet.x,y:feet.y+PED_ORIGIN_HEIGHT,z:feet.z});
                   },
                   sittingInCar:!!vehicle,
                  };
                 },
                 // CanPlayerStartMission's gates, answered from what the browser has. Its game logic state and
                 // the player's health carry the first and the last; a knockdown stands for the physical
                 // response task. A climb or doorway transition owns the player's primary task. The browser has no coop
                 // game, no event responses and no script commands given to the player, so those are none.
                 playerMissionGates:()=>({
                  statePlaying:gameLogic.state===0,coopGoingOn:false,
                  // A stationary player can still be under script control. The
                  // phone thread uses this gate before taking over the help box.
                  inControl:mission?.playerControl!==false&&playerInControlForMission(),
                  driving:!!(worldCar?.occupied||fleet?.occupied||fleet?.occupiedBike||fleet?.occupiedBoat||fleet?.occupiedPlane),
                  alive:sim.player.health>0,
                  physicalResponseTask:!!sim.knockdown,eventResponseTask:false,
                  nonDrivePrimaryTask:!!sim.climb||!!entryExits?.active||playerTasks.nonDrivePrimary,
                  attackTask:input.down('MouseFire')||input.down('ControlLeft')||input.down('ControlRight'),
                  scriptCommandEvent:false,
                 }),
                 // The browser builds its own player model and keeps no replay buffer, so a rebuild is only
                 // recorded; the law enforcers, the safety radius and the maxima are the game's own.
                 // The browser keeps the player in control of themselves whatever the script asks; taking it
                 // away would stop a free-roam session the script is only opening.
                 // The browser draws its own messages from the text the game already loaded, so the block the
                 // script names is recorded rather than swapped in.
                 // CTheZones' map zones carry the level the script asks for.
                 playerCity:()=>worldLevelAt(zones,[sim.player.position.x,-sim.player.position.z,sim.player.position.y]),
                 cityAt:(x,y,z)=>worldLevelAt(zones,[x,y,z]),
                 modelIndex:name=>scriptPickupModels?.byName.get(name.toLowerCase())?.id??-1,
                 givePlayerWeapon:(weapon,ammo)=>{const before=weapons.inventory.selected;if(weapons.inventory.give(weapon,ammo)&&weapons.inventory.selected!==before)void weaponView.equip(weapons.inventory.selected);},
                 // SetCurrentCharWeapon only picks among the weapons the ped holds: a type he does not have changes nothing.
                 // SET_CURRENT_CHAR_WEAPON on the player sets m_nChosenWeapon, which ProcessWeaponSwitch takes up on foot at
                 // once and in a vehicle not until he is out of it.
                 setPlayerCurrentWeapon:weapon=>{
                  if(driverWeaponLocked){if(weapons.inventory.owned.has(weapon))driverChosenWeapon=weapon;return;}
                  if(weapons.inventory.selected!==weapon&&weapons.inventory.owned.has(weapon)&&weapons.inventory.select(weapon))void weaponView.equip(weapons.inventory.selected);
                 },
                 setPlayerArmour:armour=>{sim.player.armour=armour;},
                 playerArmour:()=>sim.player.armour,
                 pedModelBuysDrugs:model=>pedestrians?.modelBuysDrugs(model)??false,
                 placementUprooted:(model,position)=>movedPlacements.has(placementKey(model,position)),
                 visitNewStreetPeds:visit=>pedestrians?.visitNewStreetPeds(visit),
                 randomStreetPeds:()=>(pedestrians?.scriptCandidates()??[]).map(p=>{const at=p.actor.player.position;return {ped:p,pedType:nativePedType(p.pedType)??4,model:pedestrians!.modelIdOf(p)??-1,
                  position:{x:at.x,y:-at.z,z:at.y+1},heading:(((p.actor.player.heading-Math.PI)*180/Math.PI)%360+360)%360,health:p.health,
                  // CWorld::FindRoofZFor3DCoord: anything fixed straight above the ped.
                  roofed:()=>!!sim.world.castRay(new RAPIER.Ray({x:at.x,y:at.y+1.2,z:at.z},{x:0,y:1,z:0}),200,true,RAPIER.QueryFilterFlags.ONLY_FIXED)};}),
                 adoptStreetPed:ped=>{const p=onFoot(ped);if(p)pedestrians?.adoptForScript(p);},
                 pedModelId:name=>pedestrians?.modelIdByName(name),
                 modelInArchive:id=>!!pedestrians?.hasModelId(id),
                 worldObjectsNear:(models,x,y,radius)=>importedScene?.modelPlacementsNear(models,x,y,radius)??[],
                 garageDoorModels:()=>garageDoorModels,
                 mapAttractorExists:key=>importedScene?.mapAttractorExists(key)??false,
                 mapAttractorsNear:(x,y,z,radius)=>importedScene?.mapAttractorsNear(x,y,z,radius)??[],
                 scriptAttractorScanDistance:(entity,effect,limit)=>{const ped=onFoot(entity);return ped&&pedestrians?.scriptAttractorScanDistance(ped,effect,limit);},
                 nominateScriptAttractorPed:(entity,effect,distance)=>{const ped=onFoot(entity);return ped&&pedestrians?.nominateScriptAttractorPed(ped,effect,distance);},
                 acceptsScriptAttractor:ped=>{const p=onFoot(ped);return p!==undefined&&!!pedestrians?.acceptsScriptAttractor(p);},
                 modelTriggerPoint:(model,index)=>importedScene?.modelTriggerPoint(model,index),
                 takeWorldObject:(key,taken)=>importedScene?.setModelPlacementTaken(key,taken)??false,
                 weaponTypeInfo:type=>{const info=weapons.native&&nativeWeaponInfo(weapons.native,type);return info?{slot:info.slot,model:info.models[0]}:undefined;},
                 // CText::LoadMissionText: the mission's table replaces the loaded one, so its subtitles and briefs read as
                 // text rather than keys. The GXT may still be loading at the mission's start; the request waits for it.
                 loadMissionText:name=>{const load=(t:import('./assets/gxt').NativeText)=>{try{t.loadMissionText(name);}catch(e){console.warn(`Mission text ${name}: ${(e as Error).message}`);}};
                  if(theText)load(theText);else void import('./assets/gxt').then(m=>m.loadNativeText(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href)).then(load).catch(()=>{});},
                 // The browser's own tag manager and gang wars answer these three.
                 tagsTagged:()=>tagManager?.numTagged??0,
                 tagsPercentageInArea:(x1,y1,x2,y2)=>tagManager?.percentageTaggedInArea(x1,y1,x2,y2)??0,
                 setTagsInArea:(x1,y1,x2,y2,tagged)=>{{const loaded=new Set(importedScene?.tagKeys()??[]);tagManager?.setAlphaInArea(x1,y1,x2,y2,tagged?255:0,(key,alpha)=>importedScene?.setTagAlpha(key,alpha),key=>loaded.has(key));}if(tagManager)progression.tags=tagManager.saved();},
                 nearestTagPosition:(x,y)=>{const tag=tagManager?.nearestTag(x,y);return tag&&{x:tag.position[0],y:tag.position[1],z:tag.position[2]};},
                 // CGangWars keeps the share as a fraction; the script reads it as a percentage.
                 territoryUnderControlPercentage:()=>Math.round((gangWars?.territoryUnderControlPercentage??0)*100),
                 // CCutsceneMgr::LoadCutsceneData: ResetSprintEnergy, the player's stamina back to full.
                 // ... CClothes::RebuildPlayerIfNeeded, and CWanted::ClearQdCrimes: a crime still waiting to be reported is dropped.
                 loadCutscene:name=>{sim.resetSprintEnergy();rebuildPlayerIfNeeded();law.native.clearQueuedCrimes();
                  // Keep this mission owner through any manual retries.
                  if(!cutscenes?.begin(name))return false;
                  const e=localLighting.extraColour;cutscenePreviousExtraColour={on:e.on,colour:e.hour+(e.weather-21)*8};
                  // Hold the player during the load. The audio can preload once the scene's manifest entry is known.
                  render.scriptPlayerHidden=true;sim.playerCanBeDamaged=false;law.native.everybodyBackOff=true;sim.playerHeld=true;cutsceneHoldUntil=0;
                  return true;},
                 // The cutscene is in once its cast is made and its scene is round its offset.
                 cutsceneState:()=>cutscenes&&{state:cutsceneLoadState(cutscenes),finished:cutscenes.finished,skipped:cutscenes.skipped,timeMs:cutscenes.timeMs},
                 // StartCutscene: the spline camera and the widescreen.
                 startCutscene:()=>{if(!cutscenes?.start())return false;if(mission)mission.runtime.game.widescreenOn=true;return true;},
                 // DeleteCutsceneData: the cast and the track go, the extra colour the load found comes back and the player is
                 // seen again; he stays held until the scene window holds him (the script's next area or teleport).
                 clearCutscene:()=>{
                  if(cutscenes?.state==='failed')ambienceHeldUntil=0;
                  cutscenes?.clear();mission?.runtime.game.cutsceneTrack.stop();
                  const was=cutscenePreviousExtraColour;cutscenePreviousExtraColour=undefined;
                  if(was?.on)localLighting.startExtraColour(was.colour,false);else localLighting.stopExtraColour(false);
                  render.scriptPlayerHidden=false;cutsceneFocus=undefined;cutsceneHoldUntil=performance.now()+10000;scriptSceneDirty=true;},
                 scriptModel:(model,specialName)=>fleet?.scriptVehicleModel(model)??pedestrians?.scriptPedestrianModel(model,specialName)??scriptObjectViews?.scriptObjectModel(model),
                 scriptModelAnimation:model=>{
                  const record=typeof model==='number'?scriptPickupModels?.byId.get(model):scriptPickupModels?.byName.get(model.toLowerCase());
                  return record?.animationBlock?{id:record.id,block:record.animationBlock}:undefined;
                 },
                 loadScriptAnimationBlock:async name=>{
                  const [{openStaticWorld},{loadWorldAnimationBlock}]=await Promise.all([import('./assets/staticWorldArchive'),import('./assets/worldPedAnimations')]);
                  const world=await openStaticWorld(new URL(`${import.meta.env.BASE_URL}play/world/`,location.href).href);
                  return !!(await loadWorldAnimationBlock(world,name));
                 },
                 setPlayerControl:control=>{if(control&&playerTasks.active)playerTasks.resumeControl(playerTaskBody());},
                 activateSaveMenu:()=>{
                  const point=queuedCheckpoint?.point;queuedCheckpoint=undefined;
                  openSaveMenu(point,true);
                 },
                 hasSaveGameFinished:()=>!saveDialog.open,
                 resetPlayerUponResurrection,
                 buildPlayerModel:rebuildPlayerIfNeeded,
                 // The browser's police drive themselves; stopping them where they stand would need the task
                 // clearing the original does, which it has no equivalent of yet.
                 stopAllLawEnforcers:()=>fleet?.stopAllLawEnforcers(),
                 // CPlayerInfo::MakePlayerSafe: the player takes no damage at all while it is on, the wanted
                 // system's everybody-back-off goes with it and every car's bCanBeDamaged follows. Turning it on
                 // also clears adrenaline, puts out the fires and car fires within the radius and removes every
                 // projectile; the pad shake, the replay and the law enforcers (the adapter above) have nothing to
                 // reach here, and the port's explosions do not linger to be removed.
                 makePlayerSafe:(safe,radius)=>{
                  // MakePlayerSafe sets or clears every proof SET_CHAR_PROOFS writes, so a mission's proofs end with it.
                  sim.playerCanBeDamaged=!safe;law.native.everybodyBackOff=safe;sim.playerProofs={bullet:safe,fire:safe,explosion:safe,collision:safe,melee:safe};
                  fleet?.setAllCanBeDamaged(!safe);
                  if(!safe)return;
                  // CPlayerInfo::MakePlayerSafe lifts m_fTimeCanRun out of its spent range (max(x, 0)): a winded player can
                  // sprint again as soon as the script hands control back.
                  sim.player.adrenaline=0;sim.player.stamina=Math.max(sim.player.stamina,0);sim.player.sprintExhausted=false;
                  const p=sim.player.position,at={x:p.x,y:-p.z,z:p.y};
                  weapons.fires.extinguishPoint(at,radius);
                  weapons.projectilesInBox({x:-Infinity,y:-Infinity,z:-Infinity},{x:Infinity,y:Infinity,z:Infinity},true);
                  // CWorld::ExtinguishAllCarFiresInArea visits the same complete vehicle pool.
                  const origin=mission!.runtime.world!.pedPosition!(1);
                  fleet?.extinguishVehicleFiresInArea({x:origin.x,y:origin.z,z:-origin.y},radius,vehicle=>{const fire=weapons.fires.fireOn(vehicle);if(fire){fire.script=false;fire.extinguish();}});
                 },
                 setAllVehiclesCanBeDamaged:state=>{
                  fleet?.setAllCanBeDamaged(state);
                  // The native command's false branch also extinguishes vehicle fires within 4000 of the player.
                  if(!state){const p=mission!.runtime.world!.pedPosition!(1);fleet?.extinguishVehicleFiresInArea({x:p.x,y:p.z,z:-p.y},4000,vehicle=>{const fire=weapons.fires.fireOn(vehicle);if(fire){fire.script=false;fire.extinguish();}});}
                 },
                 switchPoliceHelis:state=>{if(police)police.policeHelisAllowed=state;},
                 setGangWarsActive:state=>{gangWars?.setActive(state);},
                 syncWater:()=>{render.lighting.water.syncWater();},
                 setScriptLimitToGangSize:(size,missionMembers)=>{pedestrians?.setScriptGangLimit(size,missionMembers);},
                 setPlayerGroupSeparationRange:range=>{if(pedestrians)pedestrians.groupSeparationRange=range;},
                 playerGroupMissionCleanup:()=>{pedestrians?.missionCleanup();},
                 makeRoomInPlayerGang:(room,missionMembers)=>{pedestrians?.makeRoomForMissionPeds(room,missionMembers);},
                 setScriptPedAnimGroup:(ped,group)=>{const p=onFoot(ped);return !!p&&!!pedestrians?.setAnimGroup(p,group);},
                 registerScriptRoadblock:(a,b,gang)=>{police?.registerScriptRoadblock(a,b,gang);},
                 clearScriptRoadblocks:()=>{police?.clearScriptRoadblocks();},
                 setPlayerMaxHealth:maxHealth=>{sim.player.health=maxHealth;},
                 setPlayerHealth:health=>{if(sim.player.health>0)sim.player.health=health;},
                 setFreeHealthCare:on=>{gameLogic.freeHealthCare=on;},
                 killPlayer:()=>{sim.killPlayer();},
                 setPlayerDrownsInWater:drowns=>{sim.playerDrownsInWater=drowns;},
                 // CPed::AttachPedToEntity for the player: not while he sits in a vehicle. His collision goes, he keeps the
                 // weapon he had (m_nSavedWeapon, m_nTurretAmmo), is given this one with 30000 rounds (none for fists)
                 // and has it chosen.
                 attachPlayerToVehicle:(car,offset,side,limit,weapon)=>{
                  if(worldCar?.occupied||fleet?.occupied||fleet?.occupiedBike||fleet?.occupiedBoat||fleet?.occupiedPlane||playerPassenger||!attachedBody(car))return false;
                  const inv=weapons.inventory,previous=playerAttached;
                  const saved=attachSavedWeapon(previous);playerAttached={car,offset:{...offset},side:side&3,limit,savedWeapon:saved.weapon,savedAmmo:saved.ammo};
                  carEntry.cancel();sim.playerCollider.setEnabled(false);
                  if(weapon!==0)inv.give(weapon,30000);
                  inv.select(weapon);void weaponView.equip(inv.selected);
                  pinAttachedPlayer();return true;
                 },
                 // ATTACH_CHAR_TO_OBJECT on the player: the same attachment to a script object (the shooting range's
                 // stand, HEIST5, MANSIO1, CASINO9).
                 attachPlayerToObject:(object,offset,side,limit,weapon)=>{
                  if(worldCar?.occupied||fleet?.occupied||fleet?.occupiedBike||fleet?.occupiedBoat||fleet?.occupiedPlane||playerPassenger)return false;
                  const inv=weapons.inventory,previous=playerAttached;
                  const saved=attachSavedWeapon(previous);playerAttached={object,offset:{...offset},side:side&3,limit,savedWeapon:saved.weapon,savedAmmo:saved.ammo};
                  carEntry.cancel();sim.playerCollider.setEnabled(false);
                  if(weapon!==0)inv.give(weapon,30000);
                  inv.select(weapon);void weaponView.equip(inv.selected);
                  pinAttachedPlayer();return true;
                 },
                 detachPlayerFromVehicle:()=>{detachPlayer();},
                 setPlayerVelocity:velocity=>{sim.setPlayerVelocity(velocity);},
                 // His vehicle's move speed when he rides, his own last step's travel on foot (native axes, units a second).
                 playerVelocity:()=>{
                  const vehicle=worldCar?.occupied?worldCar.car.body:fleet?.occupied?.car.body??playerPassenger?.car.car.body??(fleet?.occupiedBike??fleet?.occupiedBoat??fleet?.occupiedPlane)?.body;
                  const v=vehicle?vehicle.linvel():sim.playerVelocity();return {x:v.x,y:-v.z,z:v.y};
                 },
                 playerAttachedObject:()=>playerAttached?.object,
                 // SET_HEADING_FOR_ATTACHED_PLAYER (iOS 0x1001fe4b4) stores the angle and the turn a frame, both made
                 // radians, for the first-person weapon camera (0x100213300). It takes the angle as its absolute
                 // horizontal angle, Beta, and the player's heading is Beta + π/2 (Process_Rocket's, gta-reversed).
                 // The attachment's own turn limit is not touched.
                 setAttachedPlayerHeading:(heading,speed)=>{attachedHeadingSwing={yaw:(heading+90)*Math.PI/180,step:speed*Math.PI/180};return true;},
                 attachedPlayerHeadingAchieved:()=>!attachedHeadingSwing||attachedHeadingSwing.step===0,
                 setAttachedPlayerHeadingLimit:(side,limit)=>{if(playerAttached){playerAttached.side=side&3;playerAttached.limit=limit;}},
                 playerAttachedVehicle:()=>playerAttached?.car,
                 setPlayerMaxArmour:maxArmour=>{sim.player.armour=maxArmour;},
                 // The script's native x and y become the browser's x and negated z.
                 // CWorld::ProcessVerticalLine from the point down to z = -1000.
                 groundLevel:(x,y,z)=>{const hit=sim.world.castRay(new RAPIER.Ray({x,y:z,z:-y},{x:0,y:-1,z:0}),z+1000,true,RAPIER.QueryFilterFlags.ONLY_FIXED);return hit?z-hit.timeOfImpact:undefined;},
                 // CEntryExitManager's flags are the script's: SET_CLOSEST_ENTRY_EXIT_FLAG and ENABLE_ENTRY_EXIT
                 // reach the same entrances the read-ahead applied at load, and now also whatever the script
                 // changes later, which the read-ahead could not see.
                 setClosestEntryExitFlag:(x,y,radius,flag,on)=>{entryExits?.setClosestFlag(x,y,radius,flag,on);},
                 switchEntryExit:(name,on)=>{entryExits?.switchAccess(name,on);},
                 setNamedEntryExitFlag:(name,flag,on)=>{entryExits?.setNamedFlag(name,flag,on);},
                 enableBurglaryHouses:on=>{entryExits?.enableBurglaryHouses(on);},
                 isProceduralInteriorActive:groupType=>importedScene?.isProceduralInteriorActive(groupType)??false,
                 disableAllEntryExits:disabled=>{if(entryExits)entryExits.disabled=disabled;},
                 // CObject's visibility by model near a point needs the object pool this browser does not keep
                 // for the world's own props; the script's own objects answer SET_OBJECT_VISIBLE instead.
                });
                // The script's wanted commands act on the player's own CWanted, not a copy of their own.
                mission.runtime.game.useWanted(law.native);
                // Meals use the live health, capacity and hunger clock, including
                // when the script runtime starts after the reaction table arrives.
                {const game=mission.runtime.game;game.stats.onUpdateMessage=displayStatUpdate;
                 game.menus.carColours=()=>fleet?.paintGrid()??[];
                 game.stats.player={body:sim.player,info:game.playerInfo,hunger};
                 if(reactionValues)game.stats.configureFood(reactionValues);
                 progression.bindTrainingStats(game.stats,{deferBody:true});
                 sim.playerLungCapacity=()=>nativeLungCapacity(game.stats.get(225),game.stats.get(22));
                 sim.playerSprintCapacity=()=>nativeSprintCapacity(game.stats.get(22));
                 sim.playerBodyMovementModifier=()=>nativeBodyMovementModifier(game.stats.get(21),game.stats.get(23));
                 sim.resetSprintEnergy();
                 // MAIN initializes once: restore its saved stat capacity before initializing player breath.
                 sim.resetPlayerBreath();
                 // CPlayerInfo::m_nMoney is the one purse the HUD shows and the score commands move.
                 game.bindMoney({get:()=>sim.money,set:v=>{sim.money=v;}});
                 if(shoppingText)game.shopping.load(shoppingText);registerStreamedScripts();
                 // Weapon skills (GetSkillStatIndex: pistol 22 to M4 31 on stats 69-78, the Tec-9 sharing machine pistol).
                 // Driving stat ownership waits until MAIN's initial zero write has completed.
                 law.native.stats=game.stats;
                 game.stats.bind(137,{get:()=>cheats.timesCheated,set:v=>{cheats.timesCheated=v;}});
                 for(let stat=69;stat<=78;stat++)game.stats.bind(stat,{get:()=>weapons.inventory.practice.get(stat-47)??0,set:v=>{weapons.inventory.practice.set(stat-47,v);}});}
                // CObjectData::SetObjectData for the script's objects: the model's OBJECT.DAT row, by the dff name the
                // IDE gives its id.
                mission.runtime.game.objects.objectInfo=model=>{
                  const name=typeof model==='number'?scriptPickupModels?.byId.get(model)?.model:model,values=name?(localObjectDefs??resolvedObjectDefs)?.get(name.toLowerCase())?.values:undefined;
                  return values&&{colDamageEffect:values.collisionDamageEffect??0,colDamageMultiplier:values.collisionDamageMultiplier??1,smashMultiplier:values.smashMultiplier??1,mass:values.mass??99999,specialCollisionResponse:values.specialCollisionResponse};
                };
                // A clump model (the IDE's anim and hier sections, and the vehicles, peds and weapons) takes an animation;
                // an atomic one (objs, tobj) does not. An unknown model is let through.
                mission.runtime.game.objects.clumpModel=model=>{
                  const record=typeof model==='number'?scriptPickupModels?.byId.get(model):scriptPickupModels?.byName.get(model.toLowerCase());
                  return !record||(record.section!=='objs'&&record.section!=='tobj');
                };
                // CGarages as CFileLoader::LoadGarage filled it from the world's grge rows.
                if(Array.isArray(data.garages))mission.runtime.game.garages.load(data.garages);
                // CGarages::Load's aCarsInSafeHouse: the cars the safehouse garages keep come from the save and go back to it.
                mission.runtime.game.garages.storedCars=progression.storedCars;
                // CGarage::Update's Pay 'n' Spray (ScmGarages: AUTHORED from re3) on the player's own vehicle, purse
                // and wanted level. A vehicle's collision spheres stand for it in the box tests, in native axes.
                {const game=mission.runtime.game,owner=mission;
                 const playerVehicle=()=>(worldCar?.occupied?worldCar:fleet?.occupied)??fleet?.occupiedBike??undefined;
                 /** PED_GETTING_OUT and the wait to slow down before it. */
                 const GETTING_OUT=new Set<string>(['waitSlow','getOut','closeOutside','jumpOut']);
                 const bodyOf=(v:{car?:{body:import('@dimforge/rapier3d-compat').RigidBody};body?:import('@dimforge/rapier3d-compat').RigidBody})=>(v.car?.body??v.body)!;
                 const spheresOf=(v:{assets:{collision:import('./assets/col').ColModel}}&Parameters<typeof bodyOf>[0])=>{
                  const body=bodyOf(v),t=body.translation(),q=body.rotation(),col=v.assets.collision,b=col.bounds;
                  const list=col.spheres.length?col.spheres.map(s=>({c:s.center,r:s.radius})):[{c:[(b.min[0]+b.max[0])/2,(b.min[1]+b.max[1])/2,(b.min[2]+b.max[2])/2] as const,r:0}];
                  return list.map(({c,r})=>{
                   // The native offset in renderer axes, turned by the body and placed, then back to native axes.
                   const vx=c[0],vy=c[2],vz=-c[1],ix=q.w*vx+q.y*vz-q.z*vy,iy=q.w*vy+q.z*vx-q.x*vz,iz=q.w*vz+q.x*vy-q.y*vx,iw=-q.x*vx-q.y*vy-q.z*vz;
                   const rx=ix*q.w+iw*-q.x+iy*-q.z-iz*-q.y,ry=iy*q.w+iw*-q.y+iz*-q.x-ix*-q.z,rz=iz*q.w+iw*-q.z+ix*-q.y-iy*-q.x;
                   return {p:[t.x+rx,-(t.z+rz),t.y+ry] as [number,number,number],r};
                  });
                 };
                 const touching=(garage:import('./engine/ScmGarages').ScmGarage,v:Parameters<typeof spheresOf>[0])=>spheresOf(v).some(s=>ScmGarages.sphereTouching(garage,s.p,s.r));
                 game.garages.respray={
                  get nowMs(){return Math.trunc(gameTimeExact);},
                  // IsStaticPlayerCarEntirelyInside (not getting out, at rest to 0.01 units a frame, every sphere in the
                  // box) and not IsAnyOtherCarTouchingGarage.
                  playerCarParkedInside:garage=>{
                   const v=playerVehicle();if(!v||carEntry.phase&&GETTING_OUT.has(carEntry.phase))return false;
                   const velocity=bodyOf(v).linvel();if(Math.hypot(velocity.x,velocity.y,velocity.z)>.5)return false;
                   if(!spheresOf(v).every(s=>ScmGarages.sphereInside(garage,s.p,s.r)))return false;
                   for(const car of fleet?.cars??[])if(car!==v&&!car.disposed&&touching(garage,car))return false;
                   return true;
                  },
                  // The respray case's own test (iOS 0x1001b41b4): under 250 health, or what IsCarSprayable refuses; a
                  // BMX-class bike gets its own line.
                  playerCarRefusal:()=>{
                   const v=playerVehicle();if(!v)return 'unsprayable';
                   if(BMX_MODELS.has(v.modelId))return 'bmx';
                   return v.health<250||!isCarSprayable(v.modelId)?'unsprayable':undefined;
                  },
                  // IsPlayerOutsideGarage: his vehicle's spheres, or a ped-sized sphere at his middle, clear of the box.
                  playerOutside:garage=>{
                   const v=playerVehicle();if(v)return !touching(garage,v);
                   const p=sim.player.position;return !ScmGarages.sphereTouching(garage,[p.x,-p.z,p.y],.5);
                  },
                  money:()=>sim.money,wantedLevel:()=>law.native.level,
                  respray:()=>{
                   // The player's car or bike (the automobiles and bikes the case works on).
                   const v=playerVehicle();if(!v)return undefined;
                   const repaired=v.health<970;
                   v.health=Math.max(v.health,1000);v.burnTimer=0;if('fix' in v)v.fix();
                   game.stats.increment(STAT_VEHICLE_RESPRAYS,1);
                   // A car on its roof comes out on its wheels: its right and up turned about its forward.
                   const body=bodyOf(v),q=body.rotation(),upY=1-2*(q.x*q.x+q.z*q.z);
                   if(upY<0)body.setRotation({x:q.y,y:-q.x,z:q.w,w:-q.z},true);
                   // SET_CAN_RESPRAY_CAR off (bShouldNotChangeColour) keeps the paint; so does a paintjob.
                   // (The iOS case asks GetRemapIndex: a car wearing a paintjob is not recoloured.)
                   const handle=owner.vehicles.handleOf(v),keepPaint=handle!==undefined&&game.resprayForbidden.has(handle)||'paintjob' in v&&v.paintjob>=0;
                   const recoloured='fix' in v&&!keepPaint&&!!fleet?.resprayCar(v);
                   owner.markResprayed(v);
                   return {repaired,recoloured};
                  },
                  pay:amount=>{sim.money=Math.max(0,sim.money-amount);},
                  goOnParole:()=>{law.native.goOnParole();},
                  holdPlayer:on=>{garageHold=on;law.native.policeBackOffGarage=on;},
                  message:id=>{game.garageMessage.trigger(id,-1,4000,-1,gameTimeMs);},
                  coin:()=>Math.random()<.5,
                  sound:event=>sound.frontend(event),
                  stats:{get:id=>game.stats.get(id),increment:(id,by)=>game.stats.increment(id,by),set:(id,value)=>game.stats.set(id,value)},
                 };
                 // CGarage::Update's bomb shops: the Pay 'n' Spray's tests of the player's car, his money and the hold, and
                 // the car's bomb.
                 const respray=game.garages.respray;
                 game.garages.bombShops={
                  get nowMs(){return respray.nowMs;},
                  playerCarParkedInside:garage=>respray.playerCarParkedInside(garage),
                  playerCarBomb:()=>{const v=playerVehicle();return v&&'fix' in v?v.bombOnBoard:undefined;},
                  playerOutside:garage=>respray.playerOutside(garage),
                  money:()=>sim.money,pay:amount=>respray.pay(amount),holdPlayer:on=>respray.holdPlayer(on),
                  message:id=>respray.message(id),
                  help:key=>hud.help(()=>gxtHudText(gxtText(key,''))),
                  sound:event=>sound.frontend(event),
                  stats:{increment:(id,by)=>game.stats.increment(id,by)},
                  // An automobile takes it (the bikes the open door turns away carry none here); the remote shop's
                  // detonator, one charge, goes into his hand.
                  fitBomb:(bomb,detonator)=>{
                   const v=playerVehicle();if(!v||!('fix' in v))return false;
                   v.bombOnBoard=bomb;v.bombInstalledByPlayer=true;
                   if(detonator&&weapons.inventory.give(40,1)){weapons.inventory.select(40);void weaponView.equip(40);}
                   return true;
                  },
                 };
                 // A bomb armed: CGarages::TriggerMessage("GA_12", -1, 3000).
                 carBombEvents.armed=()=>{game.garageMessage.trigger('GA_12',-1,3000,-1,gameTimeMs);};
                 // CGarage::Update's hideouts (the safehouse garages): where the player is, what he rides, the cars in the
                 // box and in its doorway, and CStoredCar's keeping of them while the door is down.
                 // The numeric state is the next retry time after a vehicle download fails.
                 const restoring=new WeakMap<StoredCar,'loading'|'ready'|number>();
                 const restoreRetryMs=1000;
                 const cars=()=>[...(fleet?.cars??[]),...(worldCar&&!worldCar.disposed&&!fleet?.cars.has(worldCar)?[worldCar]:[])].filter(car=>!car.disposed);
                 // CGarage::Update's tuning shops, mission garages and script garages (ScmGarages.updateDoorCase).
                 {
                  type Vehicle=Parameters<typeof spheresOf>[0];
                  const vehicleOf=(handle:number):Vehicle|undefined=>{if(!owner.vehicles.exists(handle))return undefined;const v=owner.vehicles.entity(handle) as (Vehicle&{disposed?:boolean})|undefined;return v&&!v.disposed&&'assets' in v?v:undefined;};
                  const allVehicles=()=>[...cars(),...[...(fleet?.bikes??[])].filter(b=>!b.disposed)] as (Vehicle&{wrecked?:boolean})[];
                  const ignored=(ignore?:number|'player')=>ignore==='player'?playerVehicle():ignore===undefined?undefined:vehicleOf(ignore);
                  const outside=(garage:import('./engine/ScmGarages').ScmGarage,v:Vehicle,margin:number)=>!spheresOf(v).some(s=>ScmGarages.sphereTouching(garage,s.p,s.r+margin));
                  game.garages.doors={
                   get frameCounter(){return gameFrameCounter;},
                   get nowMs(){return Math.trunc(gameTimeExact);},
                   playerCoors:()=>{const v=playerVehicle(),p=v?bodyOf(v).translation():sim.player.position;return [p.x,-p.z,p.y];},
                   playerVehicle:()=>{const v=playerVehicle();if(!v)return undefined;const p=bodyOf(v).translation();return {position:[p.x,-p.z,p.y],handlingFlags:(v.assets.handling as {values:{handlingFlags?:number}}).values.handlingFlags??0,handle:owner.vehicles.handleOf(v)};},
                   vehicleExists:handle=>!!vehicleOf(handle),
                   vehicleTouching:(garage,handle)=>{const v=vehicleOf(handle);return !!v&&touching(garage,v);},
                   // IsEntityEntirelyInside3D(margin): every sphere within the box grown by the margin.
                   vehicleInside:(garage,handle,margin)=>{const v=vehicleOf(handle);return !!v&&spheresOf(v).every(s=>ScmGarages.sphereInside(garage,s.p,s.r-margin));},
                   vehicleOutside:(garage,handle,margin)=>{const v=vehicleOf(handle);return !v||outside(garage,v,margin);},
                   playerOutside:(garage,margin)=>{const v=playerVehicle();if(v)return outside(garage,v,margin);const p=sim.player.position;return !ScmGarages.sphereTouching(garage,[p.x,-p.z,p.y],.5+margin);},
                   anyOtherCarTouching:(garage,ignore)=>{const skip=ignored(ignore);return allVehicles().some(v=>v!==skip&&!v.wrecked&&touching(garage,v));},
                   anyCarBlockingDoor:garage=>allVehicles().some(v=>touching(garage,v)&&!spheresOf(v).every(s=>ScmGarages.sphereInside(garage,s.p,s.r))),
                   // IsStaticPlayerCarEntirelyInside: not getting out, at rest to 0.01 units a frame, every sphere inside.
                   playerCarParkedInside:garage=>{
                    const v=playerVehicle();if(!v||carEntry.phase&&GETTING_OUT.has(carEntry.phase))return false;
                    const velocity=bodyOf(v).linvel();if(Math.hypot(velocity.x,velocity.y,velocity.z)>.5)return false;
                    return spheresOf(v).every(s=>ScmGarages.sphereInside(garage,s.p,s.r));
                   },
                   // IsGarageEmpty: no vehicle and no ped (CJ included) touching the box.
                   garageEmpty:garage=>{
                    if(allVehicles().some(v=>touching(garage,v)))return false;
                    const p=sim.player.position;if(!playerVehicle()&&ScmGarages.sphereTouching(garage,[p.x,-p.z,p.y],.5))return false;
                    return !(pedestrians?.targets(true)??[]).some(ped=>{const q=ped.position;return ScmGarages.sphereTouching(garage,[q.x,-q.z,q.y],.5);});
                   },
                   // ThrowCarsNearDoorOutOfGarage: 0.02 units a frame each frame, outward from the box's middle in x and y.
                   throwCarsNearDoorOut:(garage,ignore,step)=>{
                    const skip=ignored(ignore),f=garageFootprint(garage);if(!f)return;
                    for(const v of allVehicles()){
                     if(v===skip||!touching(garage,v)||spheresOf(v).every(s=>ScmGarages.pointInside(garage,s.p)))continue;
                     const body=bodyOf(v),t=body.translation(),dx=t.x-(f.minX+f.maxX)/2,dy=-t.z-(f.minY+f.maxY)/2,l=Math.hypot(dx,dy)||1,lv=body.linvel(),push=.02*50*step;
                     body.setLinvel({x:lv.x+dx/l*push,y:lv.y,z:lv.z-dy/l*push},true);
                    }
                   },
                   holdPlayer:(on,police)=>{garageHold=on;if(police)law.native.policeBackOffGarage=on;},
                   destroyVehicle:handle=>{owner.vehicles.delete(handle);},
                  };
                 }
                 game.garages.hideouts={
                  playerCentre:()=>{const v=playerVehicle(),p=v?bodyOf(v).translation():sim.player.position;return [p.x,-p.z,p.y];},
                  playerVehicle:()=>{const v=playerVehicle();return !v?undefined:BMX_MODELS.has(v.modelId)?'bmx':'vehicle';},
                  playerOutside:(garage,margin)=>{
                   const v=playerVehicle();if(v)return !spheresOf(v).some(s=>ScmGarages.sphereTouching(garage,s.p,s.r+margin));
                   const p=sim.player.position;return !ScmGarages.sphereTouching(garage,[p.x,-p.z,p.y],.5+margin);
                  },
                  carsInside:garage=>{const own=playerVehicle();return cars().filter(car=>{if(car===own)return false;const t=car.car.body.translation();return ScmGarages.pointInside(garage,[t.x,-t.z,t.y]);}).length;},
                  carBlockingDoor:garage=>cars().some(car=>touching(garage,car)&&!spheresOf(car).every(s=>ScmGarages.sphereInside(garage,s.p,s.r))),
                  // StoreAndRemoveCarsForThisHideOut: the vehicle pool from its end (here the fleet's cars and bikes, newest
                  // first); each one not a mission's with its middle in the box goes, and the first `max` with no sphere
                  // a unit clear of the box (EntityHasASphereWayOutsideGarage, iOS 0x1001b767c) are kept (StoreCar).
                  planCarStorage:(garage,max,reserved)=>{
                   const kept:StoredCar[]=[],liveFleet=fleet;
                   if(!liveFleet)return {kept,remove(){}};
                   const vehicles=[...liveFleet.cars,...liveFleet.bikes].reverse(),removals:typeof vehicles=[];
                   const removable=(v:typeof vehicles[number])=>!v.disposed&&!v.missionCar&&!v.occupied&&!reserved?.has(v);
                   const queueRemoval=(v:typeof vehicles[number])=>{removals.push(v);reserved?.add(v);};
                   for(const v of vehicles){
                    if(!removable(v))continue;
                    const body=bodyOf(v),t=body.translation();if(!ScmGarages.pointInside(garage,[t.x,-t.z,t.y]))continue;
                    if(kept.length<max&&!spheresOf(v).some(s=>!ScmGarages.sphereTouching(garage,s.p,s.r+1)))kept.push(storeVehicle(v));
                    queueRemoval(v);
                   }
                   if(reserved){
                    const blocker=vehicles.find(v=>{
                     if(!removable(v)||'locked' in v&&v.locked)return false;
                     const t=bodyOf(v).translation();return touching(garage,v)&&!ScmGarages.pointInside(garage,[t.x,-t.z,t.y]);
                    });
                    if(blocker)queueRemoval(blocker);
                   }
                   return {kept,remove:()=>{for(const v of removals)liveFleet.removeVehicle(v);}};
                  },
                  get nowMs(){return Math.trunc(gameTimeExact);},
                  playerNearDoor:(garage,distance)=>{
                   const v=playerVehicle(),p=v?bodyOf(v).translation():sim.player.position;
                   return owner.garageDoorsSnapshot().some(door=>door.garage===garage.name&&!!door.position&&Math.hypot(door.position.x-p.x,door.position.y+p.z)<distance);
                  },
                  help:key=>hud.help(gxtHudText(gxtText(key,key==='GA_21'?'You cannot store any more cars in this garage.':''))),
                  // RestoreCar (iOS 0x1001b7f20) with CWorld::Add: none until the model is in, then the car where it
                  // stood, its forward unpacked and squared with the up (as re3's), its proofs and nitro back.
                  restoreCar:(stored,impound)=>{
                   const state=restoring.get(stored);if(state==='ready'){restoring.delete(stored);return true;}
                   // Until the fleet is up the car cannot be made, and the door waits as for a model still loading.
                   const liveFleet=fleet;
                   if(!liveFleet||state==='loading'||typeof state==='number'&&gameTimeMs<state)return false;
                   const {position,rotation}=storedPlacement(stored);
                   restoring.set(stored,'loading');
                   void liveFleet.restoreStoredVehicle(stored,position,rotation,impound).then(v=>{
                    if(!alive||mission!==owner||fleet!==liveFleet||!game.garages.storedCars.some(slot=>slot.includes(stored))){
                     if(v)liveFleet.removeVehicle(v);
                     restoring.delete(stored);
                     return;
                    }
                    if(v)try{
                     restoreStoredParts(v,stored);
                     // m_awCarMods fitted again, then SetRemap(m_nPaintjob) sign-extended (iOS 0x1001b8434).
                     if('paintjob' in v){for(const model of stored.mods??[])fitVehicleUpgrade(v,model);liveFleet.setRemap(v,unpackStoredPaintjob(stored.paintjob??255));}
                     // vehicleFlags.bImpounded, which nothing reads.
                     if(impound&&'fix' in v)v.impounded=true;
                    }catch(error){liveFleet.removeVehicle(v);throw error;}
                    restoring.set(stored,'ready');
                   }).catch(error=>{
                    restoring.set(stored,gameTimeMs+restoreRetryMs);
                    console.warn('A stored car could not be restored and will retry',error);
                   });
                   return false;
                  },
                 };
                 // A car of his an area clear takes goes to the nearest impound (CGarages::StoreCarInNearestImpoundingGarage).
                 impoundCar=vehicle=>game.garages.storeCarInNearestImpoundingGarage(storeVehicle(vehicle));}
                // CAudioZones as CFileLoader::LoadAudioZone filled it from Audiozon.ipl's auzo rows.
                if(Array.isArray(data.audioZones))mission.runtime.game.audioZones.load(data.audioZones);
                if(Array.isArray(data.cullZones)&&!cullZones.attributeZones.length&&!cullZones.tunnelZones.length)cullZones.load(data.cullZones);
               }).catch(error => {
                 if (!alive) return;
                 mission = undefined;
                 console.error('ScmMission failed to start', error);
                 if (checkpoint) {
                   checkpoint.scriptsUnavailable = true;
                   return;
                 }
                 storyStartupMessage = 'The story could not load. Free roam is available.';
                 if (openingHoldAt !== undefined) {
                   openingHoldAt = undefined;
                   cameraFade.fade(1000, 1, gameTimeMs);
                 }
                 if (started) hud.message(storyStartupMessage, 10000);
                 else hud.menuMessage(storyStartupMessage);
               }).finally(() => {
                 missionStarting = false;
               });
              }
              else if(checkpoint&&!mission&&!missionStarting&&(!worldZones||!data.script))checkpoint.scriptsUnavailable=true;
              // CGangWars over the zone gang strengths. CreateAttackWave as iOS has it (0x1001b0b58): two groups, Gang1's and
              // Gang2's (attackWaveComposition), each lined up across its way in from a point of attack on the car paths.
              if(worldZones&&!gangWars){
               const toNative=(p:{x:number;y:number;z:number})=>({x:p.x,y:-p.z,z:p.y}),toBrowser=(p:{x:number;y:number;z:number})=>({x:p.x,y:p.z,z:-p.y});
               let pending:'wave'|'defenders'|undefined,ready:'wave'|'defenders'|undefined;
               let waveGeneration=0;
               const attackCreation=newCarCreationCache();
               const spawn=(kind:'wave'|'defenders',gang:number,count:number,center:{x:number;y:number;z:number},accuracy:number)=>{
                if(ready===kind){ready=undefined;return true;}
                if(!pending&&pedestrians){const generation=waveGeneration;pending=kind;void pedestrians.spawnAttackWave(gang,count,center,accuracy,kind==='defenders').then(n=>{if(generation!==waveGeneration)return;pending=undefined;if(n>0)ready=kind;}).catch(()=>{if(generation===waveGeneration)pending=undefined;});}
                return false;
               };
               const groundY=(x:number,z:number,top:number)=>{const hit=sim.world.castRay(new RAPIER.Ray({x,y:top+50,z},{x:0,y:-1,z:0}),150,true,RAPIER.QueryFilterFlags.ONLY_FIXED);return hit?top+50-hit.timeOfImpact:top;};
               // CreateAttackWave's drive-by car (iOS 0x1001b1580), while CGangWars holds none (pDriveByCar: cleared as the war
               // starts, gone with the car): Gang1's car, when one is loaded, where GenerateOneEmergencyServicesCar puts one
               // facing the player, crewed and on MISSION_DO_DRIVEBY_FARAWAY at him (GangDriveBy.adoptAttackCar).
               const spawnWaveCar=(war:GangWars)=>{
                const held=war.driveByCar as ScriptCar|symbol|undefined;
                if(typeof held==='symbol'||held&&!held.disposed&&fleet?.cars.has(held))return;
                war.driveByCar=undefined;
                const model=fleet?.gangCarModel(war.gang1);if(model===undefined||!fleet||!driveby||!emergency)return;
                const generation=waveGeneration,request=Symbol('gang-war-car'),gang=war.gang1;war.driveByCar=request;
                // The car is made at the nodes' height whether or not the collision there has streamed in (at 160 units it
                // seldom has), and waits for it, as a script's car is set down; it is an ordinary car, not the mission's.
                void emergency.placementToward(toNative(sim.player.position)).then(place=>generation===waveGeneration&&war.driveByCar===request&&place?fleet?.spawnScriptCar(model,place.position,place.heading):undefined).then(car=>{
                 if(!car){if(war.driveByCar===request)war.driveByCar=undefined;return;}
                 car.missionCar=false;
                 // A war started over meanwhile cleared the reference: the car is not this one's.
                 if(generation!==waveGeneration||war.driveByCar!==request||!driveby?.adoptAttackCar(car,gang)){fleet?.removeVehicle(car);if(war.driveByCar===request)war.driveByCar=undefined;return;}
                 war.driveByCar=car;
                }).catch(()=>{if(war.driveByCar===request)war.driveByCar=undefined;});
               };
               gangWars=new GangWars({
                nowMs:()=>elapsed*1000,player:()=>toNative(sim.player.position),playerOnMission:()=>!!mission?.playerOnAMission(),canTriggerGangWarWhenOnAMission:()=>!!mission?.runtime.game.canTriggerGangWarWhenOnAMission,playerInAircraft:()=>!!fleet?.occupiedPlane,
                canStartHere:infoIndex=>{const g=mission?.runtime.game;if(!g)return true;if(g.gangWarsTrainingMission)return infoIndex===g.gangWarTrainingZone;return !g.specificGangWarZones.length||g.specificGangWarZones.includes(infoIndex);},
                trainingMission:()=>!!mission?.runtime.game.gangWarsTrainingMission,
                territoryStat:(kind,value)=>{const stats=mission?.runtime.game.stats;if(!stats)return;if(kind==='taken')stats.increment(234,1);else if(kind==='lost')stats.increment(235,1);else{stats.set(236,value);stats.setNewRecord(237,value);}},
                weatherLA:()=>nativeWeatherRegion(sim.player.position.x,-sim.player.position.z)===WEATHER_REGION.la,zones:()=>worldZones,
                createAttackWave:(ferocity,wave)=>{
                 if(ready==='wave'){ready=undefined;return true;}
                 if(pending||!pedestrians)return false;
                 const war=gangWars!,crowd=pedestrians,d=war.difficulty,make=attackWaveComposition(ferocity,d,!!mission?.runtime.game.gangWarsTrainingMission),p=sim.player.position;
                 // Each group's point of attack: up to 20 tries of GenerateCarCreationCoors2 from the player (any bearing,
                 // circles of 50, no boats). A point the camera cannot see (IsSphereVisible, radius 7) is taken, and the
                 // tries stop once one is over 15 units from the last group's point; one it can see only while none is
                 // taken. A group with no point is not made.
                 const areas=scriptCars.pathAreas({x:p.x,z:p.z}),from=toNative(p),points:({x:number;y:number;z:number}|undefined)[]=[];
                 if(!areas)return false;
                 let previous={x:999999.875,y:999999.875,z:999999.875};
                 for(let g=0;g<2;g++){
                  let point:{x:number;y:number;z:number}|undefined;
                  for(let tries=0;tries<20;tries++){
                   const hit=generateCarCreationCoors2(areas,attackCreation,{position:from,dirX:1,dirY:0,minDot:-1,dotAbove:true,inViewDistance:50,outOfViewDistance:50,avoidSwitchedOff:false,noBoats:true},
                    {nowMs:elapsed*1000,rand:()=>Math.floor(Math.random()*0x80000000),sphereVisible:(q,r)=>!populationOutsideView(render.camera,toBrowser(q),r)});
                   if(!hit)continue;
                   const at={x:hit.position.x,y:hit.position.y,z:(1-hit.t)*hit.node1.position[2]+hit.t*hit.node2.position[2]};
                   if(populationOutsideView(render.camera,toBrowser(at),7)){point=at;if(Math.hypot(previous.x-at.x,previous.y-at.y,previous.z-at.z)>15)break;}
                   else if(!point)point=at;
                  }
                  if(point)previous=point;
                  points.push(point&&toBrowser(point));
                 }
                 if(!points[0]&&!points[1])return false;
                 const generation=waveGeneration;pending='wave';
                 void Promise.all([war.gang1,war.gang2].map((gang,i)=>{const at=points[i];return at?crowd.spawnAttackWave(gang,make.count,at,make.accuracy,false,{weapons:make,difficulty:d,health:make.health,ammo:make.ammo},{player:{x:p.x,z:p.z}}):Promise.resolve(0);}))
                  .then(n=>{
                   if(generation!==waveGeneration)return;pending=undefined;if(n[0]+n[1]>0)ready='wave';
                   // By each group's point of attack, within two units and 0.75 over the ground, CreateAttackWave leaves
                   // a PICKUP_ONCE_TIMEOUT_SLOW: health by Gang1's in the first wave, armour in the second, and in the
                   // third health by Gang1's and armour by Gang2's.
                   const kinds=wave===0?['health']:wave===1?['bodyarmour']:['health','bodyarmour'];
                   kinds.forEach((model,i)=>{
                    if(!(n[i]>0))return;
                    const at=points[i];if(!at)return;
                    const x=at.x+Math.random()*4-2,z=at.z+Math.random()*4-2,ground=groundY(x,z,at.y+1);
                    pickups.generate({id:`gangwar:${model}:${Date.now()}:${i}`,command:'GENERATED',section:'gangwar',offset:0,
                     modelId:model==='health'?1240:1242,model,dictionary:model==='health'?'icons5':'icons7',type:PICKUP_TYPE.onceTimeoutSlow,
                     category:model==='health'?'health':'armour',ammo:0,position:[x,-z,ground+.75]});
                   });
                   if(n[0]+n[1]>0&&!mission?.runtime.game.gangWarsTrainingMission)spawnWaveCar(war);
                  }).catch(()=>{if(generation===waveGeneration)pending=undefined;});
                 return false;
                },
                createDefendingGroup:(gang,point,difficulty)=>{
                 // The group gathers at the car node nearest PointOfAttack (within 400; none while the paths are not loaded),
                 // and not while the player is within 40 of that node.
                 const b=toBrowser(point),p=sim.player.position,gather=traffic?.roadNodesNear(b,400,1)[0];
                 if(!gather||Math.hypot(p.x-gather.x,p.z-gather.z)<=40)return false;
                 const ok=spawn('defenders',gang,Math.trunc(10*(.4*difficulty+.6)),{x:gather.x,y:gather.y,z:gather.z},90-difficulty*60);
                 if(ok){
                  // CreateDefendingGroup's three gang cars: on the three nearest car nodes within 100 units of the point (none
                  // within 25 of the player), facing away from the defenders' node, unlocked, released as ordinary cars.
                  const model=fleet?.gangCarModel(gang);
                  if(model!==undefined&&traffic&&fleet)for(const node of traffic.roadNodesNear(b,100,3)){
                   if(Math.hypot(node.x-p.x,node.z-p.z)<=25)continue;
                   const fx=node.x-gather.x,fz=node.z-gather.z,heading=Math.atan2(-fx,-fz);
                   void fleet.spawnTrafficCar(model,{x:node.x,y:node.y+.5,z:node.z},heading).catch(()=>{});
                  }
                  // The pickup lands within 2 units of the node, 0.75 above the ground: health when GetRandomNumberInRange(0, 2)
                  // gives 1 (one time in two), else body armour.
                  const armour=Math.floor(Math.random()*2)!==1,px=gather.x+Math.random()*4-2,pz=gather.z-(Math.random()*4-2),y=groundY(px,pz,gather.y+1);
                  pickups.generate({id:`gangwar:${Date.now()}`,command:'GENERATED',section:'gangwar',offset:0,modelId:armour?1242:1240,model:armour?'bodyarmour':'health',dictionary:armour?'icons7':'icons5',type:PICKUP_TYPE.onceTimeoutSlow,category:armour?'armour':'health',ammo:0,position:[px,-pz,y+.75]});}
                 return ok;},
                attackWaveOvercome:()=>pedestrians?.attackWaveOvercome()??true,
                releasePedsInAttackWave:(_endOfWar,restore)=>{waveGeneration++;pending=ready=undefined;if(gangWars&&typeof gangWars.driveByCar==='symbol')gangWars.driveByCar=undefined;return pedestrians?.releaseAttackWave(restore)??0;},
                releaseCarsInAttackWave:()=>driveby?.releaseCarsInAttackWave(),tellGangMembersTo:w=>pedestrians?.tellGangMembersTo(w),clearTheStreets:()=>pedestrians?.clearTheStreets(),
                message:t=>hud.message(t,4500),help:t=>hud.help(t),// War results change raw respect; the next game frame derives total respect for recruitment.
                respect:d=>{const s=mission?.runtime.game.stats;if(s){if(d>0)s.increment(68,d);else s.decrement(68,-d);}},blip:b=>{gangWarBlip=b;},zoneColours:()=>{},streamGangs:()=>{},random:Math.random});
               gangWars.updateTerritoryUnderControlPercentage();
              }}
            const pendingSavedWindow=data.followId===savedTransfer?.requestId?savedTransfer:undefined;
            const pendingEntrance=data.followId===interiorTransfer?.requestId?interiorTransfer:undefined;
            const pendingFlight=import.meta.env.DEV&&data.followId===flightTransfer?.requestId?flightTransfer:undefined;
            const checkpointReply=pendingSavedWindow?.kind==='checkpoint';
            const liveTarget=pendingSavedWindow?.kind==='script'||pendingSavedWindow?.kind==='restart'?pendingSavedWindow:undefined;
            if(pendingSavedWindow&&(data.type==='terrain'||data.type==='emptyTerrain'&&pendingSavedWindow.script&&!pendingSavedWindow.area)){
              finishSavedTerrain(pendingSavedWindow,data.type==='emptyTerrain'?emptyScriptTerrain():data);
              return;
            }
            if(data.type==='terrain'&&pendingEntrance){void finishInteriorTransfer(data);return;}
            if(data.type==='terrain'&&pendingFlight){
              const transfer=pendingFlight;flightTransfer=undefined;releaseTerrainTransfer(transfer);
              void (async()=>{try{
                const {x,y,heading}=VERDANT_MEADOWS_DEPARTURE;
                const installed=await replaceWalkTerrain({...data,followId:undefined,preservePosition:false,preferredSpawn:{x,z:-y}});
                if(!installed)throw new Error('Airfield terrain could not be installed.');
                if(!fleet||!alive)throw new Error('Aircraft fleet is unavailable.');
                // Selecting a new hangar aircraft replaces any unoccupied aircraft on its departure spot.
                for(const previous of fleet.planes){const p=previous.body.translation();if(!previous.occupied&&Math.hypot(p.x-x,p.z+y)<40)fleet.removePlane(previous);}
                const plane=await fleet.spawnPlane(transfer.modelId,x,-y,heading);
                sim.player.position={...plane.body.translation()};plane.interact();render.yaw=sim.player.heading-Math.PI;
                follower=createTerrainFollower({x,y,radius:180,lodRadius:1000,includeCollisionBounds:true});play();transfer.resolve();
              }catch(error){hud.menuMessage(String(error));transfer.reject(error);}})();return;
            }
            // A transfer's window (a negative id) that nothing waits for any more, since its request timed out.
            if(data.type==='terrain'&&data.followId!==undefined&&data.followId<0)return;
            if(data.type==='emptyTerrain'){
              // Keep the last populated window resident for the next approach to land.
              if(follower?.finish(data.followId,true)){
                if(followRequest&&followRequest.id===data.followId&&pendingScriptScene&&
                   followRequest.scriptView===pendingScriptScene.point)pendingScriptScene.empty=true;
                discardFollowWindow(data.followId);
              }
              return;
            }
            if(data.type==='terrain')scheduleWindow(data);
            if(data.type==='error'){
              if(data.followId<0&&requestedCollision.fail(data.followId))return;
              if(data.followId>0){failFollowing(data.followId,data.message);return;}
              if(pendingEntrance){failInteriorTransfer(data.message);return;}
              if(pendingSavedWindow){
                const target=pendingSavedWindow;
                if(liveTarget){failLiveTerrain(liveTarget,data.message);return;}
                releaseTerrainTransfer(target);savedTransfer=undefined;
                if(checkpointReply){failCheckpointWindow();return;}
                failCutsceneWindow(target,data.message);
                return;}
              if(pendingFlight){
                releaseTerrainTransfer(pendingFlight);flightTransfer=undefined;
                pendingFlight.reject(new Error(data.message));menuBusy(false);hud.menuMessage(data.message);
                return;
              }
              // An expired transfer's failure cannot cancel another kind of terrain request.
              if(data.followId<0)return;
              const pending=follower?.snapshot().pending;
              if(pending)failFollowing(pending,data.message);
              // The world source failed to open (followId undefined): following goes on, and its next request opens it again.
              else if(data.followId===undefined){
                if(checkpoint&&checkpoint.terrain===undefined&&!savedTransfer&&!savedTransferInstalling){checkpoint.terrain=false;checkpoint.scriptsUnavailable=true;}
                hud.menuMessage(`${data.message} The current terrain remains available.`);
              }
              else{stopFollowingTerrain();hud.menuMessage(`${data.message} The current terrain remains available.`);}
            }
          },{chunkCacheBytes:worldChunkBudget});
        }
        sceneChannel?.postMessage({ type: 'installed' });
      } catch (error) { localLighting.setModifiers([]); importedScene?.dispose(); importedScene = undefined; hud.menuMessage(error instanceof Error ? error.message : 'Scene installation failed.'); }
      finally { installingScene = false; menuSettled(); }
      if(campaign&&(freshGame||sessionLoadSlot!==undefined)&&alive&&importedScene){
        if(freshGame||checkpoint)play();
        else hud.menuMessage('That saved game is unavailable. Select another slot.');
      }
    };
    if (sceneToken) {
      hud.menuMessage('Waiting for the local imported scene…');
      sceneChannel = new BroadcastChannel(`scene-test-${sceneToken}`);
      sceneChannel.onmessage = ({ data }) => {
        if(data?.type==='region-source-error'){failFollowing(data.followId,data.message);return;}
        if(data?.type==='replace-terrain'){
          if(data.followId===undefined||acceptFollowingWindow(data))void replaceWalkTerrain(data);
          return;
        }
        if (data?.type === 'scene') {bundledProceduralAssets=data.proceduralAssets;void installScene(data);}
      };
      sceneChannel.postMessage({ type: 'ready' });
    } else {
      if(startDownload.done)hud.menuMessage(`Downloading ${WORLD_START.name}…`);else showStartDownload(true);
      // A download that still fails after its own retries offers Retry in the menu: once the connection is back the
      // package is fetched again, without reloading the page. Offline (an installed game opened in a tunnel, the shell
      // from its service worker) it says so, and goes again by itself when the device is back online.
      const loadStartScene=(pack:NonNullable<typeof startScene>['pack'])=>void pack.then(data=>{bundledProceduralAssets=data.proceduralAssets;if(startScene!.identity)data.datasetIdentity=startScene!.identity;return installScene(data);}).catch(error=>{
        if(!alive)return;
        hud.menuMessage(navigator.onLine===false?`No connection: ${WORLD_START.name} downloads once the connection is back.`:`${error instanceof Error?error.message:'The included world could not be loaded.'} Check the connection, then retry.`);
        const retry=hud.button('play');retry.hidden=false;retry.disabled=false;retry.textContent='Retry download';
        const again=()=>{window.removeEventListener('online',again);if(!alive||retry.onclick!==again)return;retry.onclick=play;retry.hidden=true;hud.menuMessage(`Downloading ${WORLD_START.name}…`);loadStartScene(readStartPack(false));};
        retry.onclick=again;window.addEventListener('online',again);
      });
      loadStartScene(startScene!.pack);
    }
  }
  frame = requestAnimationFrame(animate);
  cleanup = () => { clearScriptScenePreparation(); requestedCollision.dispose(); releaseTerrainTransfer(savedTransfer); releaseTerrainTransfer(interiorTransfer); releaseTerrainTransfer(flightTransfer); sessionCharacterChannel?.close(); disposeWater(); disposeSunTexture(); disposeObjectData?.(); disposeLighting(); characterChannel?.close();
    alive = false;if(saveDialog.open)saveDialog.close(); cutscenes?.dispose();scriptText.dispose();stopFollowingTerrain(); saveProgress();window.removeEventListener('pagehide',saveProgress);for(const type of ['pointerdown','keydown','input','change','resize'] as const)window.removeEventListener(type,redrawHeld,{capture:true});canvas.removeEventListener('webglcontextrestored',redrawHeld);party.dispose();worldFx.dispose();breakManager.resetAll();breakPieces.dispose();weatherEffects.dispose();movingFog.dispose();birdsMesh.dispose();worldCoronas.dispose();lightPools.dispose();pickups.dispose();drops.dispose();occupants.dispose();sirens.dispose();skids.dispose();wakes.dispose();wantedHud.dispose();weaponView.dispose();weapons.dispose();arsenal.dispose();traffic?.dispose(); police?.dispose(); emergency?.dispose(); driveby?.dispose(); pedestrians?.dispose(); if(fleet)fleet.dispose();else worldCar?.dispose();staticWorld?.dispose();follower?.stop();sceneChannel?.close(); importedScene?.dispose(); cancelAnimationFrame(frame); input.dispose(); sound.dispose(); render.dispose(); sim.dispose();
    window.removeEventListener('touchstart',onTouchStart,{capture:true});window.removeEventListener('touchmove',onTouchMove,{capture:true});for(const type of ['touchend','touchcancel'] as const)window.removeEventListener(type,onTouchEnd,{capture:true});for(const type of ['keydown','mousedown'] as const)window.removeEventListener(type,onKeyOrMouse,{capture:true});upright?.removeEventListener('change',onUpright);window.removeEventListener('popstate',onPopState);document.removeEventListener('fullscreenchange',onFullscreenChange);
    document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('blur', onBlur);
    document.removeEventListener('pointerlockchange', onLockChange); canvas.removeEventListener('webglcontextlost', onContextLost); canvas.removeEventListener('webglcontextrestored', onContextRestored);
  };
}
boot().catch(error => {
  console.error(error);
  const button=hud.button('play');
  if(error instanceof StartupModuleError){
    // Failed module imports can stay rejected for this document's lifetime.
    // A manual reload retries them without an automatic download loop.
    button.hidden=button.disabled=false;
    button.textContent='Retry startup';
    button.onclick=()=>{button.disabled=true;location.reload();};
    hud.menuMessage('Game code could not load. Check your connection and try again.');
    return;
  }
  button.textContent = 'Unable to start';
  hud.menuMessage(`The game needs a browser with WebGL2 enabled. ${error instanceof Error ? error.message : ''}`);
});
if (import.meta.hot) import.meta.hot.dispose(() => { cleanup(); app.replaceChildren(); });
