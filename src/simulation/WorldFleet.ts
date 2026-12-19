import {VehiclePool} from './VehiclePool';
import {vehicleInsideFireSphere} from './nativeVehicleFire';
import {chooseVehicleColors,carColorVariationCount,carPaintGrid,carPaintRgb} from '../assets/carColors';
/** CVehicleModelInfo::ChooseVehicleColour for a boat or aircraft: the model's colour rotation picks the variation. */
function rotatedColours(catalog:{colors:Parameters<typeof carColorVariationCount>[0];colourRotation:{choose(model:string,count:number,o?:object):number}},model:string){
 const count=carColorVariationCount(catalog.colors,model);
 return chooseVehicleColors(catalog.colors,model,count?catalog.colourRotation.choose(model,count):0).colors;
}
/** CWorld's MAP_Z_LOW_LIMIT: a script coordinate at or under this asks for the ground instead. */
const MAP_Z_LOW_LIMIT=-100;
import {WorldPlane,PLAYABLE_PLANES} from './WorldPlane';
import {aircraftBaseOffset} from './nativeAircraftBase';
import {fixedGroundDistance,findGroundZForCoord,GROUND_Z_FALLBACK,resolveDeferredScriptGround,type DeferredScriptGround} from './fixedGround';
import {WorldBoat,PLAYABLE_BOATS} from './WorldBoat';
import {worldZoneAt,worldLevelAt,type WorldZone,type WorldZones} from '../assets/worldZones';
import RAPIER from '@dimforge/rapier3d-compat';
import {Quaternion,Vector3,type Scene} from 'three';
import {rcBanditHitsCarWheels} from './nativeRcBandit';
import type {Simulation} from './Simulation';
import {WorldCar} from './WorldCar';
import {openStaticWorld} from '../assets/staticWorldArchive';
import {requireAsset} from '../assets/binary';
import {openStaticWorldVehicles} from '../assets/staticWorldVehicles';
import {loadFixedWorldCar,isBuildableCar} from '../assets/fixedWorldCar';
import {bikeRestBottom} from '../vehicle/nativeBikeWheels';
import {vehicleFitsStaticSpawn} from './nativeVehicleBody';
import type {ColModel} from '../assets/col';
import {vehicleExtraFrames,type TakeVehicleExtraSlots} from '../vehicle/nativeVehicleExtras';
import {loadFixedWorldBike} from '../assets/fixedWorldBike';
import {WorldBike,PLAYABLE_BIKES} from './WorldBike';
import {WEATHER_REGION,nativeWeatherRegion} from '../world/weatherRegion';
import {rollDoorLock,rollAlarm,generatorFlags,parkedCarLimit,generatorInRange,GENERATOR_RANGE,GENERATOR_BOAT_VISIBLE_RANGE,GENERATOR_HEIGHT,GENERATE_EVEN_IF_CLOSE_FRAMES,GENERATOR_TAKEN_WAIT_MS,GENERATOR_PROCESS_MS} from '../assets/worldCarGenerators';
import {populationCycleAt,pickPopulationCarModel,pickCarModelFromGroup,gangCarShare,dominantGang,copCarShare,dealerStreamingSlot,populationTargets} from '../assets/populationCycle';
import {CHEATS} from './nativeCheats';
// StreamOneNewCar checks these independently: the last enabled group wins.
const TRAFFIC_THEME_GROUPS=[['funhouse',33],['ninja',32],['fastTraffic',31],['cheapTraffic',30],['countryTraffic',3],['beachParty',4]] as const;
import {GangCarRoster} from './nativePedRoster';
import { trafficDriverBudget, clampBudget } from '../world/popcycle';
import type {WorldCarGenerator} from '../assets/worldCarGenerators';
import {WorldTrain,trainCarriageModel} from './WorldTrain';
import {TRAIN_TYPES,TRAIN_TRACK_FILES,readTrainTrack,stationDistances,type TrainTrack} from './nativeTrainTracks';
import {createAmbientTrain,createMissionTrain,nextStation,setTrainCruiseSpeed,setTrainSpeed,skipTrainToAllowedStation,trainStationControl,type NativeTrainCarriage,type TrainLighting} from './nativeTrain';
import {NativeTrainPopulation,type AmbientTrainPlan} from './nativeTrainPopulation';
import {RailGroundQuery,type RailGroundSources} from './railGroundQuery';
import {nativeDayNightBalance} from '../world/nativeDayNight';
import type {loadWorldRoadMaterials} from '../assets/worldRoadMaterials';
import {detonateStickyBomb} from '../vehicle/nativeCarBomb';
import {VehiclesOfInterest} from '../vehicle/vehiclesOfInterest';
import {damagedPositionFrame,EXHAUST_NODE,isValidModForVehicle,REPLACED_COMPONENT_FRAMES,upgradePositionFrame,vehicleModSlot,WHEEL_NODE} from '../vehicle/nativeVehicleUpgrades';
import {isRemapMaterial,remapColours,remapName} from '../vehicle/nativeVehicleRemap';
import {TexturePool} from '../assets/TexturePool';
import {MODEL_FLAG} from './nativeDoor';
import type {ModelTexture} from '../assets/modelTextures';
import type {StoredCar} from '../engine/ScmGarages';
import type {NativeCarAssets} from './installNativeCar';
import {PED_SOLVER_GROUPS} from './solverGroups';
import {PED_BOUND_RADIUS} from '../ped/nativePedScanner';
import {repeatSectorSearch,type ObjectSectorBounds} from './nativeObjectSearch';

type FleetVehicle=WorldCar|WorldBike|WorldBoat|WorldPlane|WorldTrain;
type NetworkCarState={id:string;modelId:number;position:{x:number;y:number;z:number};rotation:{x:number;y:number;z:number;w:number};velocity:{x:number;y:number;z:number};angularVelocity:{x:number;y:number;z:number};health:number;wrecked:boolean;damage:{panels:number[];doors:number[];wheels:number[]};colors:number[][]};
export interface RoadblockClearance {
 keepVehicle:(vehicle:FleetVehicle)=>boolean;
 temporaryObjects?:()=>Iterable<{bodyHandle:number;position:RAPIER.Vector;radius:number;sectorBounds?:ObjectSectorBounds;remove:()=>void}>;
}
const MISSION_CLEAR_LIMIT=16;
const CHEAT_ROAD_TURNS=[0,-Math.PI/4,Math.PI/4,-Math.PI/2,Math.PI/2,-3*Math.PI/4,3*Math.PI/4,Math.PI];
const vehicleCollision=(vehicle:FleetVehicle)=>vehicle instanceof WorldTrain?vehicle.asset.collision:vehicle.assets.collision;
/** CCarCtrl::PruneVehiclesOfInterest drops a vehicle of interest 180000 ms after it was last registered. */
const VEHICLE_OF_INTEREST_MS=180000;
const TRAIN_SCAN_RADIUS=3,WORLD_LAST_SECTOR=119;
const trainSector=(coordinate:number)=>Math.floor(Math.fround(coordinate)*Math.fround(.02)+60);
/** Resolve one random-model generator against a membership pool (CCarGenerator
 * model -1): uniform pick, keeping the record identity for once-per-session
 * ownership. Empty pools leave the generator for a later window. */
export function resolveRandomParkedRecord(record:WorldCarGenerator,pool:readonly number[],random:()=>number=Math.random,info?:(modelId:number)=>PickableCar|undefined){
 if(record.modelId!==-1||!pool.length)return undefined;
 const modelId=info?pickRandomCar(pool,info,random,true,true):pool[Math.floor(random()*pool.length)%pool.length];
 return modelId===undefined?undefined:{...record,modelId};
}
/** What CLoadedCarGroup::PickRandomCar reads of a model: its vehicles.ide class and frequency, whether the script
 * suppressed it, and how many of it are in the world (m_nRefCount). */
export interface PickableCar {vehicleClass:string;frequency:number;suppressed:boolean;instances:number}
/** CLoadedCarGroup::PickRandomCar (0x611C50): up to ten draws weighted by frequency (a draw in [0, sum) walks the
 * list, taking the first model whose frequency reaches what is left); a draw of a suppressed model, or of one with
 * more than two in the world when `notTooMany`, is thrown away. With `onlyNormal` only the normal, poor family,
 * rich family and motorbike classes take part. */
export function pickRandomCar(pool:readonly number[],info:(modelId:number)=>PickableCar|undefined,random:()=>number,notTooMany:boolean,onlyNormal:boolean){
 const choices=pool.filter(id=>{const i=info(id);return !!i&&(!onlyNormal||['normal','poorfamily','richfamily','motorbike'].includes(i.vehicleClass.toLowerCase()));});
 if(!choices.length)return undefined;
 const sum=choices.reduce((total,id)=>total+info(id)!.frequency,0);
 for(let tries=0;tries<10;tries++){
  let draw=Math.floor(random()*sum),picked=choices[choices.length-1];
  for(const id of choices){const frequency=info(id)!.frequency;if(frequency>=draw){picked=id;break;}draw-=frequency;}
  const i=info(picked)!;
  if(!i.suppressed&&(!notTooMany||i.instances<=2))return picked;
 }
 return undefined;
}
// Allow five metres of movement while a model loads and keep its body
// throughout that same range. The generator measures horizontal distance
// independently of elevation, including on hills and raised roads.
function inGeneratorRange(focus:{x:number;y:number;z:number},x:number,y:number,z:number,visibleBoat=false){
 const radius=visibleBoat?GENERATOR_BOAT_VISIBLE_RANGE:GENERATOR_RANGE;
 return Math.abs(y-focus.y)<=GENERATOR_HEIGHT+5&&Math.hypot(x-focus.x,z-focus.z)<radius+5;
}

/** Native parked cars: fixed-model records plus random-model generators resolved through the popcycle car
 * membership, scheduled as CCarGenerator::Process does (the 140 to 160 unit approach band, the start window, the
 * day and night parked limits, a minute's wait after the player takes the car, regeneration once the car is gone)
 * and fitted with the record's door lock and alarm chances. */
export class WorldFleet {
 onVehicleAdded?:(vehicle:WorldCar|WorldBike|WorldBoat|WorldPlane)=>void;
 onNetworkCarDamage?:(id:string,hit:{amount:number;piece?:number;explosive:boolean;direction?:{x:number;y:number;z:number};kind?:'bullet'|'melee'|'fire';weapon?:number;byPlayer?:boolean;point?:{x:number;y:number;z:number}})=>void;
 private readonly vehicleAdded=(vehicle:WorldCar|WorldBike|WorldBoat|WorldPlane)=>this.onVehicleAdded?.(vehicle);
 private readonly carPool=new VehiclePool<WorldCar>(this.vehicleAdded);
 readonly cars:Set<WorldCar>=this.carPool;
 keepConvoyVehicle?:(vehicle:WorldCar|WorldBike)=>boolean;
 /** CPlayerInfo::m_pRemoteVehicle, separate from every occupied getter. */
 remoteVehicle?:WorldCar|WorldPlane;
 private remoteWasMission=false;
 setRemoteVehicle(vehicle:WorldCar|WorldPlane|undefined){
  if(this.remoteVehicle){this.remoteVehicle.remoteControlled=false;this.remoteVehicle.missionCar=this.remoteWasMission;}
  this.remoteVehicle=vehicle;
  if(!vehicle)return;
  this.remoteWasMission=vehicle.missionCar;vehicle.remoteControlled=true;vehicle.missionCar=true;
  if(vehicle instanceof WorldCar){vehicle.autopilot=undefined;vehicle.scriptDriven=false;vehicle.driverInput=true;}
  else{vehicle.autopilot=undefined;if(vehicle.planePilot)vehicle.planePilot.mission=0;if(vehicle.heliPilot)vehicle.heliPilot.mission=0;}
 }
 get controlledPlane(){return this.remoteVehicle?(this.remoteVehicle instanceof WorldPlane?this.remoteVehicle:undefined):this.occupiedPlane;}
 /** RcbanditCheckHitWheels: each candidate once, with GetWheelPosn transformed into the Bandit's local frame. */
 remoteBanditTouchesWheels(simple:(car:WorldCar)=>boolean=()=>false){
  const bandit=this.remoteVehicle;if(!(bandit instanceof WorldCar)||bandit.modelId!==441||bandit.disposed)return false;
  const origin=bandit.car.body.translation(),inverse=new Quaternion().copy(bandit.car.body.rotation()).invert(),box=bandit.nativeBody;
  for(const car of this.cars){
   if(car===bandit||car.disposed||car.assets.vehicle.type!=='car'||car.modelId===441)continue;
   const p=car.car.body.translation(),dx=origin.x-p.x,dy=p.z-origin.z;if(Math.abs(dx)>=10||Math.abs(dy)>=10)continue;
   const rotation=new Quaternion().copy(car.car.body.rotation());
   const wheels=['wheel_lf_dummy','wheel_lb_dummy','wheel_rf_dummy','wheel_rb_dummy'].map(name=>{
    const pos=car.car.nativeFramePosition(name);if(!pos)return undefined;
    const local=new Vector3(pos.x,pos.z,-pos.y).applyQuaternion(rotation).add(p).sub(origin as Vector3).applyQuaternion(inverse);
    return {x:local.x,y:-local.z,z:local.y};
   });
   if(rcBanditHitsCarWheels(box.boundsMin,box.boundsMax,{modelId:car.modelId,automobile:true,deltaX:dx,deltaY:dy,
    simple:simple(car),compression:car.suspensionCompression,frontWheelSize:car.assets.vehicle.frontWheelSize??0,wheels}))return true;
  }
  return false;
 }
 /** CWeather's rainy state, for the ONLY_WHEN_RAINING extra component rule. */
 raining?:()=>boolean;
 /** The player's own vehicle paint, which ChooseVehicleColour avoids repeating on a new car of the same model. */
 private playerColours(){const car=this.occupied;const indices=car?.assets.colourIndices;return car&&indices?{model:car.assets.vehicle.model,indices}:undefined;}
 private readonly planePool=new VehiclePool<WorldPlane>(this.vehicleAdded);
 readonly planes:Set<WorldPlane>=this.planePool;
 private readonly boatPool=new VehiclePool<WorldBoat>(this.vehicleAdded);
 readonly boats:Set<WorldBoat>=this.boatPool;
 private readonly bikePool=new VehiclePool<WorldBike>(this.vehicleAdded);
 readonly bikes:Set<WorldBike>=this.bikePool;
 /** The live members of the native vehicle pool, across all supported classes. */
 *nativeVehicles(){
  for(const vehicle of this.cars)if(!vehicle.disposed)yield{vehicle,automobile:true};
  for(const vehicle of this.bikes)if(!vehicle.disposed)yield{vehicle,automobile:false};
  for(const vehicle of this.boats)if(!vehicle.disposed)yield{vehicle,automobile:false};
  for(const vehicle of this.planes)if(!vehicle.disposed)yield{vehicle,automobile:true};
  for(const vehicle of this.trains)if(!vehicle.disposed)yield{vehicle,automobile:false};
 }
 /** Script queries can run in the same instruction batch as creation or a teleport.
  * The broad phase still indexes the previous locations. Sync collider poses without
  * stepping physics, then test the live vehicle pool including frozen vehicles. */
 private anyVehicleCollider(origin:RAPIER.Vector,reach:number,hit:(collider:RAPIER.Collider)=>boolean){
  this.sim.world.propagateModifiedBodyPositionsToColliders();
  for(const {vehicle} of this.nativeVehicles()){
   const body=vehicle.car.body;
   if(!body.isValid()||!body.isEnabled())continue;
   const p=body.translation(),{center:[x,y,z],radius}=vehicleCollision(vehicle).bounds;
   const range=reach+radius+Math.hypot(x,y,z);
   if((p.x-origin.x)**2+(p.y-origin.y)**2+(p.z-origin.z)**2>range*range)continue;
   for(let i=0;i<body.numColliders();i++){
    const c=body.collider(i);
    if(c.isEnabled()&&!c.isSensor()&&hit(c))return true;
   }
  }
  return false;
 }
 vehicleBlocksRay(ray:RAPIER.Ray,length:number){
  return this.anyVehicleCollider(ray.origin,length,c=>c.intersectsRay(ray,length));
 }
 vehicleInSphere(center:RAPIER.Vector,radius:number){
  const sphere=new RAPIER.Ball(radius),rotation={x:0,y:0,z:0,w:1};
  return this.anyVehicleCollider(center,radius,c=>c.intersectsShape(sphere,center,rotation));
 }
 /** FindObjectsIntersectingCube tests the model radius about the body origin on each axis. */
 vehicleInBox(min:RAPIER.Vector,max:RAPIER.Vector){
  for(const {vehicle} of this.nativeVehicles()){
   const body=vehicle.car.body;
   if(!body.isValid()||!body.isEnabled())continue;
   const p=body.translation(),r=vehicleCollision(vehicle).bounds.radius;
   if(p.x+r>=min.x&&p.x-r<=max.x&&p.y+r>=min.y&&p.y-r<=max.y&&p.z+r>=min.z&&p.z-r<=max.z)return true;
  }
  return false;
 }
 vehicleBodyHandles(){
  const ids=new Set<number>();
  for(const {vehicle} of this.nativeVehicles())ids.add(vehicle.car.body.handle);
  return ids;
 }
 /** StopAllLawEnforcersInTheirTracks changes the current move speed only. */
 stopAllLawEnforcers(){
  for(const car of this.cars){
   if(car.lawEnforcer&&!car.disposed&&car.body.isValid())car.body.setLinvel({x:0,y:0,z:0},true);
  }
 }
 /** CWorld::SetAllCarsCanBeDamaged (PC 0x5668F0, iOS 0x100276910): current valid pool entries only. */
 setAllCanBeDamaged(enabled:boolean){for(const {vehicle}of this.nativeVehicles())vehicle.canBeDamaged=enabled;}
 /** CVehicle::ExtinguishCarFire's represented health/burn state and the host's attached CFire.
  * Full CDamageManager engine-status integration remains outside this host. */
 extinguishVehicleFiresInArea(center:{x:number;y:number;z:number},radius:number,stopFire:(vehicle:object)=>void){
  for(const {vehicle,automobile}of this.nativeVehicles()){
   if(!vehicleInsideFireSphere(vehicle.car.body.translation(),center,radius))continue;
   if(!vehicle.wrecked)vehicle.health=Math.max(300,Math.fround(vehicle.health));
   if(automobile)(vehicle as WorldCar|WorldPlane).burnTimer=0;
   stopFire(vehicle);
  }
 }
 /** The trains' carriages (CTrain), engine first within each train, and the tracks they run on. */
 readonly trains=new Set<WorldTrain>();
 railLightingSources?:()=>RailGroundSources|undefined;
 private readonly trainGround:RailGroundQuery;
 private readonly trainCollisionWindows:{minX:number;maxX:number;minY:number;maxY:number}[]=[];
 private tracks?:Promise<TrainTrack[]>;
 private loadedTracks?:TrainTrack[];
 private nextAmbientTrackLoadMs=0;
 private readonly trainPopulation=new NativeTrainPopulation();
 private pendingTrain?:{plan:AmbientTrainPlan;loading?:boolean;assets?:Awaited<ReturnType<WorldFleet['loadTrainAssets']>>};
 private readonly trainOf=new Map<NativeTrainCarriage,WorldTrain>();
 private catalogReady:Promise<Awaited<ReturnType<typeof openStaticWorldVehicles>>>;
 private zones?:WorldZones;
 private populationZone?:WorldZone;
 private currentZone?:{infoLabel:string;textLabel:string;zoneInfoIndex:number;level:number;populationType?:number;livePopulationType?:number;gangStrength?:readonly number[];dealerStrength?:number;noCops?:boolean;races?:number};
 private gangCars?:GangCarRoster;
 setZones(zones:WorldZones){
  if(this.zones!==zones){this.populationZone=undefined;this.currentZone=undefined;}
  this.zones=zones;
 }
  /** SUPPRESS_CAR_MODEL: the models CStreaming is told not to bring in for traffic, which the script sets and
   * clears. A suppressed model is passed over when a civilian car is drawn, as CStreaming would not have it
   * in memory to draw. */
  suppressedModels:()=>ReadonlySet<number|string>=()=>new Set();
  /** CTheZones' info record for a zone, as the running script has it. The browser's own copy was read out of
   * the script's bytes before anything ran them, so it is a new game's profile and nothing later; this is the
   * live one, and it answers first wherever it has a record. */
  scriptZoneInfo?:(zoneInfoIndex:number)=>{popType:number;gangStrength:readonly number[];dealerStrength:number;noCops:boolean;popRaces:number}|undefined;
  /** CPopCycle::Update keeps the zone pointer and sampled population type at 950 or higher. */
  updatePopulationZone(){
   if(!this.zones)return;
   const p=this.sim.worldFocus,point:[number,number,number]=[p.x,-p.z,p.y];
   const refresh=p.y<950||!this.populationZone;
   const zone=this.populationZone=refresh?worldZoneAt(this.zones,point):this.populationZone!;
   const live=this.scriptZoneInfo?.(zone.zoneInfoIndex),stored=this.zones.population?.[zone.zoneInfoIndex];
   const livePopulationType=live?.popType??stored?.popType;
   this.currentZone={infoLabel:zone.infoLabel,textLabel:zone.textLabel,zoneInfoIndex:zone.zoneInfoIndex,
    level:worldLevelAt(this.zones,point),
    populationType:refresh?livePopulationType:this.currentZone?.populationType,livePopulationType,
    gangStrength:live?.gangStrength??stored?.gangStrength,
    dealerStrength:live?.dealerStrength??stored?.dealerStrength,
    noCops:live?.noCops??stored?.noCops,
    races:live?.popRaces??stored?.races};
  }
  populationGangStrengths(){return this.currentZone?.gangStrength;}
  populationZoneIndex(){return this.populationZone?.zoneInfoIndex;}
  private livePopulationType(){return this.currentZone?.livePopulationType??this.currentZone?.populationType;}
  /** Native-coordinate WATER.DAT height query shared with spawned aircraft. */
  waterLevel?:(x:number,y:number,z?:number,touchingWater?:boolean,normal?:number[])=>number|undefined;
  /** Native popcycle traffic models for the current zone, weekday and clock (a car group drawn by its
   * popcycle percentage, then a random model of it); the fixed trio covers missing zones, calendars and
   * unloadable models. */
  trafficModel(){return this.trafficPick().modelId;}
  pendingVehicleModels(){return this.catalog?.pendingVehicleModels()??0;}
  /** The gang vehicle roster follows the same streaming pass as the gang ped mask. */
  streamGangCars(needed:number){
   const catalog=this.catalog;if(!catalog)return;
   this.gangCars??=new GangCarRoster(catalog.carGroups,Math.random,id=>isBuildableCar(catalog,catalog.definitions.find(v=>v.id===id)));
   this.gangCars.update(needed);
  }
  gangCarModel(gang:number){return this.gangCars?.model(gang);}
  riotRoadblockFallback(){
   const catalog=this.catalog;if(!catalog)return undefined;
   const residents=[...new Set([...this.cars].filter(car=>car.trafficOrigin&&!car.lawEnforcer).map(car=>car.modelId))].reverse();
   const type=this.livePopulationType();
   const appropriate=new Set(type!==undefined&&type>=0&&type<20?catalog.populationCarModelsAt(type,this.sim.weekDay,Math.floor(this.sim.timeMinutes/60)%24):[]);
   for(const inZone of [true,false]){
    for(const id of residents){
     const def=catalog.definitions.find(v=>v.id===id);
     if(appropriate.has(id)===inZone&&isBuildableCar(catalog,def)&&!['big','moped','motorbike'].includes(def?.vehicleClass?.toLowerCase()??''))return id;
    }
   }
  }
  /** A traffic car: the popcycle's gang share of the zone's cars comes from the dominant gang's resident car with
   * gang drivers (CCarCtrl::ChooseModel is a retail stub; the share is the m_NumGangs_Cars ratio, drawn per car),
   * the rest from the civilian car groups. */
  trafficPick():{modelId:number|undefined;gang?:number}{
   const row=this.popRow(),strengths=this.currentZone?.gangStrength;
   if(row&&strengths&&Math.random()<gangCarShare(row,strengths,this.livePopulationType()??-1,this.currentZone?.dealerStrength)*this.populationCarTargetScale()){
    const gang=dominantGang(strengths),modelId=gang>=0?this.gangCarModel(gang):undefined;
    // A suppressed model is not in memory for the gang draw either, so that draw falls through to a civilian.
    if(modelId!==undefined&&!this.suppressedModels().has(modelId))return {modelId,gang};
   }
   const forced=this.forceRandomCarModel();
   return {modelId:forced===-1?this.civilianTrafficModel():forced};
  }
  private civilianTrafficModel(){
   const catalog=this.catalog;
   if(catalog&&this.currentZone){
    const theme=TRAFFIC_THEME_GROUPS.find(([cheat])=>CHEATS.isActive(cheat));
    if(theme){
     const suppressed=this.suppressedModels();
     return pickCarModelFromGroup(catalog.carGroups[theme[1]]?.models,Math.random,id=>this.eligibleCivilianVehicle(catalog,id,suppressed));
    }
   }
   return this.civilianModelInMemory();
  }
  private eligibleCivilianVehicle(catalog:NonNullable<WorldFleet['catalog']>,id:number,suppressed:ReadonlySet<number|string>){
   return !suppressed.has(id)&&(this.isTrafficMotorcycle(id)||isBuildableCar(catalog,catalog.definitions.find(v=>v.id===id)));
  }
  /** Whether the next traffic car is a cruising patrol car: the popcycle's cop share of the zone's cars, drawn per
   * car (CCarCtrl::ChooseModel is a retail stub); never in a zone INITIAL marks no-cops. */
  patrolCarDue(){
   const row=this.popRow(),zone=this.currentZone,type=this.livePopulationType();
   if(!row||!zone||zone.noCops||type===undefined)return false;
   return Math.random()<copCarShare(row,type,zone.gangStrength,zone.dealerStrength)*this.populationCarTargetScale();
  }
  /** CTheScripts::ForceRandomCarModel, shared by civilian ChooseModel only (iOS 0x100190410). */
  forceRandomCarModel:()=>number=()=>-1;
  isTrafficMotorcycle(modelId:number){
   return !!PLAYABLE_BIKES[modelId]&&this.vehicleIdeType(modelId)==='bike';
  }
  /** Existing resident/popcycle draw, also used by car parks; it does not read the traffic override. */
  civilianModelInMemory(){
   const catalog=this.catalog;
   let models:number[]|undefined;
   const popType=this.livePopulationType();
   const suppressed=this.suppressedModels();
   const drivable=(id:number)=>!!catalog&&this.eligibleCivilianVehicle(catalog,id,suppressed);
   if(catalog&&Number.isInteger(popType)&&popType!>=0&&popType!<20){
    // CStreaming::LoadZoneVehicle: a car group drawn by its popcycle percentage, then a random model of it.
    try{const row=populationCycleAt(catalog.populationCycle,popType!,this.sim.weekDay,Math.floor(this.sim.timeMinutes/60)%24);const weighted=pickPopulationCarModel(row,catalog.carGroups,Math.random,drivable);if(weighted!==undefined)return weighted;}catch{}
    try{models=[...catalog.populationCarModelsAt(popType!,this.sim.weekDay,Math.floor(this.sim.timeMinutes/60)%24)].filter(drivable);}catch{models=undefined;}
   }
   const fallback=[492,404,551].filter(id=>!suppressed.has(id));
   const pool=models?.length?models:fallback.length?fallback:[492,404,551];
   return pool[(this.trafficCursor++)%pool.length];
  }
  private trafficCursor=0;
  /** The fleet car whose rigid body has the handle, for vehicle collision records. */
  carByBody(handle:number){for(const c of this.cars)if(!c.disposed&&c.car.body.handle===handle)return c;return undefined;}
  /** A bike or boat by body handle (BlowUpCarsInPath touches every vehicle type). */
  vehicleByBody(handle:number){for(const b of this.bikes)if(!b.disposed&&b.body.handle===handle)return b;for(const b of this.boats)if(b.body.handle===handle)return b;return undefined;}
  /** VEHICLES.IDE class of a model (normal, poorfamily, executive, big, ...), once the catalog has loaded. */
  vehicleClass(modelId:number){return this.catalog?.definitions.find(v=>v.id===modelId)?.vehicleClass;}
  /** The catalog's upgrade tables by vehicle model id, for the mod shops' script questions; undefined until it is in. */
  upgradeTables(){
   const catalog=this.catalog;if(!catalog)return undefined;
   const name=(model:number)=>catalog.definitions.find(v=>v.id===model)?.model;
   return {
    upgradesOf:(model:number)=>{const n=name(model);return n?catalog.upgrades.upgradesOf(n):[];},
    modSlotOf:(model:number)=>vehicleModSlot(catalog.upgrades.placeOf(model)),
    remapCount:(model:number)=>{const n=name(model);return n?catalog.upgrades.remapsOf(n).length:0;},
    colourCount:(model:number)=>{const n=name(model);return n?carColorVariationCount(catalog.colors,n):0;},
    /** IsValidModForVehicle of an upgrade for a vehicle model. */
    isValidMod:(upgrade:number,model:number)=>{
     const n=name(model),definition=catalog.definitions.find(v=>v.id===model),set=definition?.wheelUpgradeClass;
     const wheels=set!==undefined&&set>=0?(catalog.upgrades.carMods.wheels.get(set)??[]).map(w=>catalog.upgrades.idOf(w)).filter((id):id is number=>id!==undefined):undefined;
     return isValidModForVehicle(upgrade,catalog.upgrades.placeOf(upgrade),n?catalog.upgrades.upgradesOf(n):[],wheels);
    },
    /** An upgrade's name (veh_mods.ide) and place. */
    upgradeId:(name:string)=>catalog.upgrades.idOf(name),
    upgradeName:(upgrade:number)=>catalog.upgrades.nameOf(upgrade),
    upgradePlace:(upgrade:number)=>catalog.upgrades.placeOf(upgrade),
   };
  }
  /** Request or release both models in CStreaming's linked upgrade pair. A request can precede the catalog. */
  setUpgradeRequired(model:number|string,required:boolean){
   const update=({upgrades}:Awaited<typeof this.catalogReady>)=>{
    if(this.disposed)return;
    const id=typeof model==='number'?model:upgrades.idOf(model);
    if(id===undefined)return;
    const linked=upgrades.linkedPart(id);
    for(const part of linked===undefined?[id]:[id,linked]){
     if(required)void upgrades.partAsset(part,true).catch(error=>this.failures.set(`upgrade:${part}`,String(error)));
     else upgrades.releasePart(part);
    }
   };
   if(this.catalog)update(this.catalog);
   else void this.catalogReady.then(update).catch(()=>{});
  }
  /** The iOS streaming check only succeeds when the model and its linked upgrade are resident. */
  upgradeLoaded(model:number|string){
   const upgrades=this.catalog?.upgrades;
   if(!upgrades||this.disposed)return false;
   const id=typeof model==='number'?model:upgrades.idOf(model);
   if(id===undefined||!upgrades.loadedPart(id))return false;
   const linked=upgrades.linkedPart(id);
   return linked===undefined||!!upgrades.loadedPart(linked);
  }
  /** The cars a car park's script made (bIsCarParkVehicle, RANDOM_VEHICLE): removed far off as the parked ones are. */
  private carParkCars=new Set<WorldCar|WorldBike>();
  /** CCarCtrl::NumRandomCars: the traffic and the car parks' cars (the generators' are NumParkedCars). */
  get numRandomCars(){let n=this.carParkCars.size;for(const car of this.cars)if(car.trafficOrigin&&!car.disposed)n++;for(const bike of this.bikes)if(bike.ambientRider&&!bike.disposed)n++;return n;}
  /** CREATE_RANDOM_CAR_FOR_CAR_PARK (the iOS executable's, 0x1001d95ac): with 44 random cars or fewer about, a car
   * CStreaming::ms_vehiclesLoaded.PickRandomCar gives (any number of it in the world, the normal, family and motorbike
   * classes only; here a draw from the zone's traffic cars, up to ten tries) set down at the point (renderer axes) its
   * base on it, turned to `heading` (CreateCarForScript's convention), the space cleared for it, RANDOM_VEHICLE and
   * STATUS_ABANDONED, engine off, bIsCarParkVehicle; a motorbike as a bike. Undefined when none is made. */
  async spawnCarParkCar(position:{x:number;y:number;z:number},heading:number){
   if(this.numRandomCars>44)return undefined;
   let model:number|undefined;
   for(let tries=0;tries<10&&model===undefined;tries++){
    const draw=this.civilianModelInMemory(),vehicleClass=draw===undefined?undefined:this.vehicleClass(draw)?.toLowerCase();
    if(draw!==undefined&&vehicleClass&&['normal','poorfamily','richfamily','motorbike'].includes(vehicleClass))model=draw;
   }
   if(model===undefined)return undefined;
   const vehicle=await this.spawnScriptVehicle(model,position,heading).catch(()=>undefined);
   if(!vehicle||!(vehicle instanceof WorldCar||vehicle instanceof WorldBike))return undefined;
   vehicle.missionCar=false;if(vehicle instanceof WorldCar)vehicle.driverless=true;
   this.carParkCars.add(vehicle);return vehicle;
  }
  /** VEHICLES.IDE model name of a model id, once the catalog has loaded. */
  modelName(modelId:number){return this.catalog?.definitions.find(v=>v.id===modelId)?.model;}
  async trafficCarBounds(modelId:number){
   return (await this.catalogReady).collisionBounds(modelId);
  }
  // Vehicles come from vehicles.ide, separate from the map's placement
  // records. Numeric SCM requests may arrive before the catalog opens.
  scriptVehicleModel(model:number|string){
   const id=typeof model==='number'?model:this.vehicleDefinition(model)?.id;
   if(id===undefined||id<400||id>611)return undefined;
   return {
    id,
    resident:()=>{
     if(this.catalog?.retainedModelReady(id))return true;
     for(const {vehicle} of this.nativeVehicles())if(vehicle.modelId===id)return true;
     return false;
    },
    retain:(owner:object)=>this.catalog?this.catalog.retainModel(id,owner):this.catalogReady.then(catalog=>catalog.retainModel(id,owner)),
    release:(owner:object)=>{
     if(this.catalog)this.catalog.releaseModel(id,owner);
     else void this.catalogReady.then(catalog=>catalog.releaseModel(id,owner),()=>{});
    },
   };
  }
  async retainPoliceVehicle(modelId:number){await (await this.catalogReady).retainModel(modelId);}
  releasePoliceVehicle(modelId:number){this.catalog?.releaseModel(modelId);}
  /** CColModel::m_boundBox of a vehicle model (GET_MODEL_DIMENSIONS), native: read once from the loaded model and
   * kept; undefined while it loads (the first ask starts it), null for a model that is no vehicle. */
  private modelBoxes=new Map<number,{min:{x:number;y:number;z:number};max:{x:number;y:number;z:number}}|null|'loading'>();
  modelBounds(modelId:number){
   const known=this.modelBoxes.get(modelId);if(known!==undefined)return known==='loading'?undefined:known;
   const catalog=this.catalog;if(!catalog)return undefined;
   if(!catalog.definitions.some(v=>v.id===modelId)){this.modelBoxes.set(modelId,null);return null;}
   this.modelBoxes.set(modelId,'loading');
   void catalog.collisionBounds(modelId).then(b=>{this.modelBoxes.set(modelId,{min:{x:b.min[0],y:b.min[1],z:b.min[2]},max:{x:b.max[0],y:b.max[1],z:b.max[2]}});})
    .catch(error=>{this.modelBoxes.delete(modelId);this.failures.set(`bounds:${modelId}`,String(error));});
   return undefined;
  }
  private vehicleDefinition(model:number|string){
   const name=typeof model==='string'?model.toLowerCase():undefined;
   return this.catalog?.definitions.find(v=>name===undefined?v.id===model:v.model.toLowerCase()===name);
  }
  /** CVehicleModelInfo::m_nVehicleType as vehicles.ide spells it (car, mtruck, quad, heli, plane, boat, train, bike,
   * bmx, trailer), by id or by dff name; undefined for a model that is no vehicle, null until the catalog loads. */
  vehicleIdeType(model:number|string){
   if(!this.catalog)return null;
   return this.vehicleDefinition(model)?.type;
  }
  /** cHandlingDataMgr's nMonetaryValue for a vehicle model (its IDE row's handling name), 0 for none. */
  modelMonetaryValue(model:number|string){
   if(!this.catalog)return 0;
   const definition=this.vehicleDefinition(model);
   return definition?this.catalog.handling.records.find(r=>r.name===definition.handling)?.values.monetaryValue??0:0;
  }
  /** The player's zone level: 0 countryside, 1 Los Santos, 2 San Fierro, 3 Las Venturas. */
  zoneLevel(){return this.currentZone?.level??0;}
  private popRow(popType=this.currentZone?.populationType){
   const catalog=this.catalog;
   if(!catalog||!Number.isInteger(popType)||popType!<0||popType!>=20)return undefined;
   try{return populationCycleAt(catalog.populationCycle,popType!,this.sim.weekDay,Math.floor(this.sim.timeMinutes/60)%24);}catch{return undefined;}
  }
  /** Popcycle density caps for the current zone and clock (native maxPeds/maxCars
   * ratios with a 36/44 device clamp; denser native peaks thin by distance band). */
  pedLimits(){
   const row=this.popRow();
   if(!row)return undefined;
   const { peds } = clampBudget(row.maxPeds, row.maxPeds + 8);
   return {civilians: peds,total: Math.min(44,peds+8)};
  }
  /** CWeather::Rain for the popcycle's other-peds damping (main wires the weather). */
  rain?:()=>number;
  /** CPopCycle::UpdatePercentages lowers type targets during a local riot. */
  riotsHere?:()=>boolean;
  private populationCarTargetScale(){return this.riotsHere?.()?0.75:1;}
  /** CCarCtrl::CarDensityMultiplier (SET_CAR_DENSITY_MULTIPLIER; main wires the script's). */
  carDensity?:()=>number;
  /** CPopCycle::Update's ped targets for the zone and clock, with the zone's gang strengths for the gang picker. */
  pedTargets(){
   const row=this.popRow(),zone=this.currentZone,type=this.livePopulationType();
   if(!row||!zone||type===undefined)return undefined;
   const maxPeds=this.riotsHere?.()?Math.min(20,row.maxPeds):row.maxPeds;
   return {...populationTargets(row,type,zone.gangStrength,zone.dealerStrength,this.rain?.()??0,maxPeds),gangStrengths:zone.gangStrength,noCops:!!zone.noCops};
  }
  dealerSlot(){
   const targets=this.pedTargets(),zone=this.currentZone;
   if(!targets||!zone||!this.outside())return undefined;
   const p=this.sim.player.position;
   return dealerStreamingSlot(targets.dealers,nativeWeatherRegion(p.x,-p.z)===WEATHER_REGION.sf,zone.races??0);
  }
  /** The popcycle zone type, city and group percentages for the civilian roster. CPopulation::CurrentWorldZone comes
   * from CWeather::WeatherRegion: San Fierro 1, Las Venturas 2, and Los Santos, the desert and the countryside 0. */
  pedZone(){
   const type=this.livePopulationType(),zone=this.currentZone;if(type===undefined||!zone)return undefined;
   const row=this.popRow(type);if(!row)return undefined;
   const region=nativeWeatherRegion(this.sim.player.position.x,-this.sim.player.position.z);
   const city=(region===WEATHER_REGION.sf?1:region===WEATHER_REGION.lv?2:0) as 0|1|2;
   return {zoneType:row.zoneType,city,groups:row.groups,races:zone.races};
  }
  /** The browser's own population scale for traffic (the touch controls' Population setting; 1 elsewhere). */
  trafficScale=1;
  /** Ambient traffic driver cap: the popcycle car maximum for the zone and hour, ceiling 14, by trafficScale and the
   * script's car density. CCarCtrl::GenerateOneRandomCar makes no car once the random cars reach
   * CarDensityMultiplier × MaxNumberOfCarsInUse (iOS 0x10018e044), so a density of 0 stops new traffic. */
  trafficDrivers(){
   const density=this.carDensity?.()??1;if(density<=0)return 0;
   const row=this.popRow();
   if(!row)return undefined;
   return Math.max(2,Math.round(trafficDriverBudget(row.maxCars)*this.trafficScale*density));
  }
  private randomParkedRecord(candidates:readonly WorldCarGenerator[],groundAt:(record:WorldCarGenerator)=>unknown){
  const record=candidates.find(record=>record.modelId===-1&&groundAt(record));
  if(!record)return undefined;
  // DoInternalProcessing keeps the model it picked (-actualModelId) for the next time, until the player takes the car,
  // and the colours its first car got.
  const kept=this.randomModels.get(record.id);
  if(kept)return {...record,modelId:kept.model,primaryColor:kept.colours?.[0]??-1,secondaryColor:kept.colours?.[1]??-1};
  const catalog=this.catalog,suppressed=this.suppressedModels();
  const info=(id:number):PickableCar|undefined=>{const v=catalog?.definitions.find(d=>d.id===id);if(!v)return undefined;
   let instances=0;for(const vehicle of [...this.cars,...this.bikes])if(vehicle.modelId===id)instances++;
   return {vehicleClass:v.vehicleClass,frequency:v.frequency,suppressed:suppressed.has(id)||suppressed.has(v.model.toLowerCase()),instances};};
  const resolved=resolveRandomParkedRecord(record,this.parkedPool(),Math.random,info);
  if(resolved)this.randomModels.set(record.id,{model:resolved.modelId});
  return resolved&&{...resolved,primaryColor:-1,secondaryColor:-1};
 }
 /** Current popcycle car membership for parked picks (fixed trio fallback). */
 private parkedPool(){
  const catalog=this.catalog,popType=this.currentZone?.populationType;
  try{
   if(catalog&&Number.isInteger(popType)&&popType!>=0&&popType!<20){
    const models=[...catalog.populationCarModelsAt(popType!,this.sim.weekDay,Math.floor(this.sim.timeMinutes/60)%24)].filter(id=>!!PLAYABLE_BIKES[id]||isBuildableCar(catalog,catalog.definitions.find(v=>v.id===id)));
    if(models.length)return models;
   }
  }catch{/* fall through to the fixed trio */}
  return [492,404,551];
 }
 private records:readonly WorldCarGenerator[]=[];
 /** Records mid-spawn (their asset load is pending). */
 private pendingGenerators=new Map<string,{record:WorldCarGenerator;cleared:boolean}>();
 /** A live vehicle occupies one parking slot and owns its generator until taken or removed. */
 private generated=new Map<WorldCar|WorldBike|WorldBoat|WorldPlane,string>();
 /** The cars the player has driven (not the traffic's), with the last time he sat in it: the culling's side of CCarCtrl's
  * vehicles of interest, kept from removal for three minutes (PruneVehiclesOfInterest) and then an ordinary abandoned
  * car, removed far off. */
 private driven=new Map<WorldCar,number>();
 /** CCarCtrl's apCarsToKeep: the two vehicles he was last in, any kind and however made (the cull list above is the
  * port's own). */
 readonly vehiclesOfInterest=new VehiclesOfInterest<WorldCar|WorldBike|WorldBoat|WorldPlane>();
 /** CCarCtrl::IsThisVehicleInteresting. */
 isVehicleOfInterest(vehicle:WorldCar|WorldBike|WorldBoat|WorldPlane){return !vehicle.disposed&&this.vehiclesOfInterest.has(vehicle);}
 /** CCarCtrl::ClearInterestingVehicleList. */
 clearInterestingVehicleList(){this.vehiclesOfInterest.clear();}
 /** CWorld::RemoveVehicleAndItsOccupants's CGarages::StoreCarInNearestImpoundingGarage: a car or bike of interest an
  * area clear takes goes to the impound (then RemoveFromInterestingVehicleList). */
 onImpound?:(vehicle:WorldCar|WorldBike)=>void;
 private impoundIfInteresting(vehicle:WorldCar|WorldBike){if(this.isVehicleOfInterest(vehicle))this.onImpound?.(vehicle);this.vehiclesOfInterest.remove(vehicle);}
 /** CCarGenerator's m_nNextGenTime and bWaitUntilFarFromPlayer per record. */
 private generatorState=new Map<string,{nextGen:number;waitFar:boolean}>();
 /** CTheCarGenerators::GenerateEvenIfPlayerIsCloseCounter: the start window lets nearby generators fill at once. */
 private closeCounter=GENERATE_EVEN_IF_CLOSE_FRAMES;
 /** Vehicle interest persists through a film. CTheCarGenerators::Process
  * skips the film and counts down the nearby window only after processing. */
 tickFrame(frame=0,timeMs=0,passengerOf?:WorldCar|WorldPlane|WorldBike,cutscene=false){
  const ridden=this.occupied??this.occupiedBike??this.occupiedBoat??this.occupiedPlane??passengerOf;
  if(ridden)this.vehiclesOfInterest.register(ridden,timeMs);
  this.vehiclesOfInterest.prune(timeMs,frame,this.sim.player.position.y);
  this.update(timeMs,cutscene);
  if(!cutscene&&this.closeCounter>0)this.closeCounter--;
 }
 /** The model a random-model generator picked (saved as -actualModelId), kept until the player takes its car, and the
  * colours its first car got (m_nPrimaryColor and m_nSecondaryColor, from -1). */
 private randomModels=new Map<string,{model:number;colours?:[number,number]}>();
 /** Reopen the start window (a teleport or a fresh spawn), as CCarCtrl::GenerateRandomCars does at the start. */
 generateEvenIfClose(){this.closeCounter=GENERATE_EVEN_IF_CLOSE_FRAMES;}
 private failures=new Map<string,string>();
 /** Generators whose spawn is still loading. */
 private get busy(){return this.pendingGenerators.size>0;}
 private disposed=false;
 private networked=false;
 private networkHost=false;
 private readonly networkReplicaLoads=new Map<string,Promise<void>>();
 private networkWanted=new Set<string>();
 setNetworkAuthority(host:boolean){
  const changed=!this.networked||this.networkHost!==host;this.networked=true;this.networkHost=host;if(!changed)return;
  if(host){this.networkWanted.clear();for(const car of this.cars){if(car.networkReplica)car.car.body.setBodyType(RAPIER.RigidBodyType.Dynamic,true);car.networkReplica=false;car.networkDriver=undefined;if(car.networkId?.startsWith('car-'))car.networkId=undefined;}return;}
  for(const car of [...this.cars])if(!car.networkReplica&&!car.missionCar&&!car.occupied)this.removeVehicle(car);
 }
 networkSnapshot():NetworkCarState[]{
  if(!this.networkHost)return [];
  const p=this.sim.player.position;
  return [...this.cars].filter(car=>!car.disposed&&Math.hypot(car.car.body.translation().x-p.x,car.car.body.translation().z-p.z)<150)
   .sort((a,b)=>a.distance()-b.distance()).slice(0,16).map(car=>{
    const body=car.car.body,q=body.rotation();car.networkId??=`car-${body.handle}`;
    return {id:car.networkId,modelId:car.modelId,position:{...body.translation()},rotation:{x:q.x,y:q.y,z:q.z,w:q.w},velocity:{...body.linvel()},angularVelocity:{...body.angvel()},health:car.health,wrecked:car.wrecked,
     damage:{panels:[...car.damageState.panels],doors:[...car.damageState.doors],wheels:[...car.damageState.wheels]},colors:(car.assets.colors??[]).map(row=>[...row])};
   });
 }
 applyNetworkSnapshot(value:unknown){
  if(this.networkHost||!Array.isArray(value))return;
  const rows=value.filter((row):row is NetworkCarState=>!!row&&typeof row.id==='string'&&row.id.length<=48&&Number.isSafeInteger(row.modelId)&&
   row.position&&[row.position.x,row.position.y,row.position.z].every(Number.isFinite)&&row.rotation&&[row.rotation.x,row.rotation.y,row.rotation.z,row.rotation.w].every(Number.isFinite)&&
   row.velocity&&[row.velocity.x,row.velocity.y,row.velocity.z].every(Number.isFinite)&&row.angularVelocity&&[row.angularVelocity.x,row.angularVelocity.y,row.angularVelocity.z].every(Number.isFinite)&&
   Number.isFinite(row.health)&&typeof row.wrecked==='boolean'&&row.damage&&Array.isArray(row.damage.panels)&&Array.isArray(row.damage.doors)&&Array.isArray(row.damage.wheels)&&Array.isArray(row.colors));
  this.networkWanted=new Set(rows.map(row=>row.id));
  for(const car of [...this.cars])if(car.networkReplica&&car.networkId&&!this.networkWanted.has(car.networkId))this.removeVehicle(car);
  for(const row of rows){
   let car=[...this.cars].find(candidate=>candidate.networkId===row.id);
   if(!car){
    let closest=35;
    for(const candidate of this.cars){if(candidate.networkReplica||candidate.missionCar&&!candidate.occupied||candidate.modelId!==row.modelId)continue;const p=candidate.car.body.translation(),d=Math.hypot(p.x-row.position.x,p.y-row.position.y,p.z-row.position.z);if(d<closest){closest=d;car=candidate;}}
    if(car){car.networkId=row.id;car.networkReplica=true;}
   }
   if(!car){this.loadNetworkReplica(row);continue;}
   this.applyNetworkCarState(car,row);
  }
 }
 applyNetworkDrivers(members:readonly {id:string;state:{x:number;y:number;z:number;vehicleId?:string;vehicleControls?:{steering:number;throttle:number;brake:number;handbrake:boolean}}}[]){
  if(!this.networkHost)return;
  for(const car of this.cars){if(car.networkDriver&&this.remoteVehicle!==car)car.remoteControlled=false;car.networkDriver=undefined;}
  for(const member of members){const state=member.state;if(!state.vehicleId||!state.vehicleControls)continue;const car=[...this.cars].find(candidate=>candidate.networkId===state.vehicleId);if(!car||car.disposed||car.wrecked||car.occupied||Math.hypot(car.car.body.translation().x-state.x,car.car.body.translation().y-state.y,car.car.body.translation().z-state.z)>8)continue;
   if(this.remoteVehicle!==car)car.remoteControlled=true;car.networkDriver=state.vehicleControls;
  }
 }
 applyNetworkCarHit(id:string,hit:{amount:number;piece?:number;explosive:boolean;direction?:{x:number;y:number;z:number};kind?:'bullet'|'melee'|'fire';weapon?:number;byPlayer?:boolean;point?:{x:number;y:number;z:number}}){
  if(!this.networkHost)return false;
  const car=[...this.cars].find(candidate=>candidate.networkId===id);
  if(!car||car.disposed||car.networkReplica)return false;
  return car.damage(hit.amount,undefined,hit.explosive,hit.direction,{kind:hit.kind,weapon:hit.weapon,byPlayer:hit.byPlayer,point:hit.point,piece:hit.piece});
 }
 private loadNetworkReplica(row:NetworkCarState){
  if(this.networkReplicaLoads.has(row.id))return;
  const load=(async()=>{
   const catalog=await this.catalogReady;
   if(this.networkHost||this.disposed||!this.networkWanted.has(row.id))return;
   const assets=await loadFixedWorldCar(catalog,{modelId:row.modelId,primaryColor:-1,secondaryColor:-1,plateRegion:nativeWeatherRegion(this.sim.player.position.x,-this.sim.player.position.z),raining:this.raining?.()??false,playerColours:this.playerColours()});
   if(this.networkHost||this.disposed||!this.networkWanted.has(row.id))return;
   if(Array.isArray(row.colors)&&row.colors.length===4&&row.colors.every(color=>Array.isArray(color)&&color.length===3&&color.every(Number.isFinite)))assets.colors=row.colors.map(color=>[...color]) as unknown as NonNullable<typeof assets.colors>;
   const p=row.position,q=row.rotation,heading=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.z*q.z));
   const car=new WorldCar(this.sim,this.scene,assets,p,this.road,heading);car.networkId=row.id;car.networkReplica=true;this.trackCar(car);
   car.car.body.setRotation(q,true);car.car.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);this.applyNetworkCarState(car,row);
  })().catch(()=>{}).finally(()=>this.networkReplicaLoads.delete(row.id));
  this.networkReplicaLoads.set(row.id,load);
 }
 private applyNetworkCarState(car:WorldCar,row:NetworkCarState){
  const body=car.car.body,p=row.position,q=row.rotation;
  if(body.bodyType()!==RAPIER.RigidBodyType.KinematicPositionBased)body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);
  body.setEnabled(true);body.setTranslation(p,true);body.setRotation(q,true);body.setLinvel(row.velocity,false);body.setAngvel(row.angularVelocity,false);
  const damage=car.damageState,damageChanged=car.health!==row.health||car.wrecked!==row.wrecked||row.damage.panels.some((v,i)=>damage.panels[i]!==v)||row.damage.doors.some((v,i)=>damage.doors[i]!==v)||row.damage.wheels.some((v,i)=>damage.wheels[i]!==v);
  if(damageChanged)car.applyNetworkDamageState({health:row.health,wrecked:row.wrecked,...row.damage});
  car.networkReplica=true;car.networkId=row.id;
  car.onNetworkDamage=hit=>this.onNetworkCarDamage?.(row.id,hit);
  const currentColors=car.assets.colors;
  if(row.colors.length===4&&row.colors.every((color,i)=>color.length===3&&color.some((v,j)=>currentColors?.[i][j]!==v))){
   const colors=row.colors.map(color=>[...color]) as unknown as NonNullable<typeof car.assets.colors>;
   car.assets.colors=colors;car.car.setColors(colors);
  }
 }
 private nextCheck=0;
 private catalog?:Awaited<ReturnType<typeof openStaticWorldVehicles>>;
 constructor(private sim:Simulation,private scene:Scene,private road:Awaited<ReturnType<typeof loadWorldRoadMaterials>>,starter:WorldCar|undefined,private readonly base:string){
  this.trainGround=new RailGroundQuery(sim.world);
  if(starter){starter.playerVehicle=()=>this.occupied;starter.playerBikeBody=()=>this.occupiedBike?.body.handle;this.trackCar(starter);}
  this.catalogReady=openStaticWorld(base).then(openStaticWorldVehicles);
  void this.catalogReady.then(catalog=>{if(!this.disposed)this.catalog=catalog;}).catch(error=>this.failures.set('catalog',String(error)));
 }
 private trackCar(car:WorldCar){
  car.otherTrain=handle=>{for(const t of this.trains)if(!t.disposed&&t.body.handle===handle)return t;return undefined;};
  car.trainCollisionActive=this.trainCollisionActive;
  this.cars.add(car);
 }
 private readonly trainCollisionCentre=new Vector3();
 private readonly trainCollisionActive=(car:WorldCar,{x,z}:{x:number;z:number})=>{
  const windows=this.trainCollisionWindows;if(!windows.length)return false;
  const {center:[cx,cy,cz],radius}=car.assets.collision.bounds;
  const offset=this.trainCollisionCentre.set(cx,cz,-cy).applyQuaternion(car.car.body.rotation());
  const bx=x+offset.x,by=-(z+offset.z);
  const left=trainSector(bx-radius),right=trainSector(bx+radius),bottom=trainSector(by-radius),top=trainSector(by+radius);
  // Use local 50-unit sectors rather than wrapping distant coordinates onto the same repeat list.
  return windows.some(w=>left<=w.maxX&&right>=w.minX&&bottom<=w.maxY&&top>=w.minY)&&
   (this.sim.collisionLoaded?.(x,z)??true);
 };
 canChangePopulation:(point:{x:number;y:number;z:number},radius:number)=>boolean=()=>true;
 /** The centres of the peds around, for CCarGenerator::CheckForBlockage (main wires the pedestrians). */
 pedCentres:()=>readonly {x:number;y:number;z:number}[]=()=>[];
 /** CCarGenerator::CheckForBlockage (0x6F32E0): a vehicle or ped whose bounding sphere reaches the new car's in 2D
  * (FindObjectsKindaColliding) and whose box comes within a unit of the new car's height span. Native point and bounds;
  * a ped stands in as a unit sphere with its box a unit either side of its centre. */
 private blocked(point:readonly [number,number,number],bounds:{radius:number;min:readonly number[];max:readonly number[]}){
  const hit=(p:{x:number;y:number;z:number},radius:number,minZ:number,maxZ:number)=>
   Math.hypot(p.x-point[0],-p.z-point[1])<bounds.radius+radius&&p.y+maxZ+1>point[2]+bounds.min[2]&&p.y+minZ-1<point[2]+bounds.max[2];
  for(const vehicle of [...this.cars,...this.bikes,...this.boats,...this.planes]){
   // FindObjectsKindaColliding scans world entities. A vehicle waiting for its terrain still occupies the spot.
   const b=vehicle.assets.collision?.bounds;
   if(!b||vehicle.disposed)continue;
   if(hit(vehicle.car.body.translation(),b.radius,b.min[2],b.max[2]))return true;
  }
  const player=this.sim.player.position;
  if(hit({x:player.x,y:player.y+1,z:player.z},1,-1,1))return true;
  return this.pedCentres().some(p=>hit(p,1,-1,1));
 }
 takeCustomPlate?:(modelId:number)=>string|undefined;
 /** Current CWeather region and the model's SCM 0771 design byte, read when fitting a bumper. */
 plateWeatherRegion?:()=>number;
 customPlateDesign?:(modelId:number)=>number|undefined;
 /** CVehicle's constructor consumes the model's pending text only if this instance has a plate material. */
 private installCustomPlate(assets:Pick<NativeCarAssets,'vehicle'|'plate'|'textures'>,takePlate?:(()=>string|undefined)|null,generatorText?:string){
  if(!assets.plate)return;
  const pending=takePlate===undefined?this.takeCustomPlate?.(assets.vehicle.id):takePlate?.();
  // CCarGenerator's special text replaces the model's pending text for this spawn.
  const text=generatorText||pending;
  if(text!==undefined)this.catalog?.setPlateText(assets,text);
 }
 prepareTrafficDriver?:(modelId:number)=>void;
 /** Test the selected model at its actual heading. Keep the bottom just
  * above the road, as at the final physics spawn. */
 trafficSpaceBlocked(position:RAPIER.Vector,heading:number,bounds:ColModel['bounds']){
  const {min,max}=bounds,rotation=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),heading);
  const halfHeight=(max[2]-min[2])/2;
  const centre=new Vector3((min[0]+max[0])/2,halfHeight+.1,-(min[1]+max[1])/2).applyQuaternion(rotation).add(position);
  const shape=new RAPIER.Cuboid((max[0]-min[0])/2,halfHeight,(max[1]-min[1])/2);
  return !!this.sim.world.intersectionWithShape(centre,rotation,shape);
 }
 async spawnTrafficCar(modelId:number,position:{x:number;y:number;z:number},heading:number,canPublish:()=>boolean=()=>true,roadblock?:RoadblockClearance){
  if(this.networked&&!this.networkHost)return;
  const catalog=await this.catalogReady;
  if(!roadblock)this.prepareTrafficDriver?.(modelId);
  const assets=await loadFixedWorldCar(catalog,{modelId,primaryColor:-1,secondaryColor:-1,plateRegion:nativeWeatherRegion(this.sim.player.position.x,-this.sim.player.position.z),raining:this.raining?.()??false,playerColours:this.playerColours()});
  if(this.disposed)throw new Error('World fleet disposed.');
  if(!canPublish())return;
  // Asset loading can cross a terrain-streaming update; recheck support and
  // spawn clearance immediately before allocating physics and render resources.
  const top=position.y+3,hit=this.sim.world.castRayAndGetNormal(new RAPIER.Ray({...position,y:top},{x:0,y:-1,z:0}),6,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
  if(!hit||(!roadblock&&hit.normal.y<.8))return;
  const ground=top-hit.timeOfImpact;
  const at={...position,y:ground-assets.collision.bounds.min[2]+.1};
  if(roadblock?!this.clearRoadblockSpace(at,heading,assets.collision.bounds,roadblock):
   this.trafficSpaceBlocked({...position,y:ground},heading,assets.collision.bounds))return;
   this.installCustomPlate(assets);
   const car=new WorldCar(this.sim,this.scene,assets,at,this.road,heading);
   if(roadblock){
    // CRoadBlocks tests the seated car's up vector, not the surface normal at its centre.
    car.placeOnRoadProperly(this.isScriptGround);
    const q=car.car.body.rotation();
    if(1-2*(q.x*q.x+q.z*q.z)<=.94){car.dispose();return;}
   }
   car.fadeIn();car.otherCar=handle=>this.carByBody(handle);car.otherVehicle=handle=>this.vehicleByBody(handle);
   car.trafficOrigin=true;car.playerVehicle=()=>this.occupied;car.playerBikeBody=()=>this.occupiedBike?.body.handle;car.waterLevel=this.waterLevel;this.trackCar(car);return car;
 }
 async spawnTrafficMotorcycle(modelId:number,position:{x:number;y:number;z:number},heading:number,canPublish:()=>boolean){
  const catalog=await this.catalogReady;
  this.prepareTrafficDriver?.(modelId);
  const assets=await loadFixedWorldBike(catalog,{modelId,primaryColor:-1,secondaryColor:-1});
  if(this.disposed||!canPublish())return undefined;
  const top=position.y+3,hit=this.sim.world.castRayAndGetNormal(new RAPIER.Ray({...position,y:top},{x:0,y:-1,z:0}),6,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
  if(!hit||hit.normal.y<.8)return undefined;
  const {bounds}=assets.collision,y=top-hit.timeOfImpact-bikeRestBottom(assets.model,assets.wheelFrames,bounds.min[2],assets.vehicle.frontWheelSize,assets.vehicle.rearWheelSize);
  if(this.blocked([position.x,-position.z,y],bounds))return undefined;
  this.installCustomPlate(assets);
  const bike=new WorldBike(this.sim,this.scene,assets,{...position,y},heading,this.road);
  bike.waterLevel=this.waterLevel;bike.ambientRider=true;bike.setClumpAlpha(0);this.bikes.add(bike);return bike;
 }
 isScriptGround?:(collider:RAPIER.Collider)=>boolean;
 isRoadblockMapGeometry?:(collider:RAPIER.Collider)=>boolean;
 roadblockPeds?:()=>Iterable<{handle:number;position:RAPIER.Vector}>;
 roadblockObjects?:()=>Iterable<{key:string;bodyHandle?:number;position:RAPIER.Vector;radius:number;sectorBounds?:ObjectSectorBounds}>;
 scriptGroundReady?:(x:number,z:number)=>boolean;
 private scriptSpawnGroundReady(x:number,z:number){return this.scriptGroundReady?.(x,z)??this.sim.collisionLoaded?.(x,z)??true;}
 private scriptSpawnGround({x,y,z}:{x:number;y:number;z:number}){
  if(y>MAP_Z_LOW_LIMIT)return {height:y,deferred:false};
  const ready=this.scriptSpawnGroundReady(x,z);
  return {height:ready?findGroundZForCoord(this.sim.world,x,z,this.isScriptGround):GROUND_Z_FALLBACK,deferred:!ready};
 }
 /** The browser can return a handle before the destination terrain enters the physics world. */
 private clearScriptSpawnSpace(vehicle:WorldCar|WorldBike|WorldBoat|WorldPlane,deferred:boolean,offset:number){
  if(!deferred){this.clearSpaceFor(vehicle);return;}
  this.deferScriptVehicleGround(vehicle,offset);
 }
 /** Keep the vehicle static until the destination is in the physics world. A later move supersedes this one. */
 deferScriptVehicleGround(vehicle:WorldCar|WorldBike|WorldBoat|WorldPlane,offset:number,destination?:DeferredScriptGround,onSettled?:()=>void){
  const body=vehicle.car.body,start=body.translation();
  if(destination&&vehicle instanceof WorldCar)vehicle.waitingForCollision=false;
  body.setEnabled(false);
  vehicle.settleSpawnGround=()=>{
   const at=body.translation();
   const stillAtSpawn=at.x===start.x&&at.y===start.y&&at.z===start.z;
   if(stillAtSpawn&&!this.scriptSpawnGroundReady(at.x,at.z))return false;
   vehicle.settleSpawnGround=undefined;
   // A warp or recording can take ownership of the pose before the terrain arrives.
   if(stillAtSpawn){
    const ground=destination?(resolveDeferredScriptGround(this.sim.world,destination)??GROUND_Z_FALLBACK):
     findGroundZForCoord(this.sim.world,at.x,at.z,this.isScriptGround);
    const pose={x:at.x,y:ground+offset,z:at.z};
    body.setTranslation(pose,true);
    if(body.isKinematic())body.setNextKinematicTranslation(pose);
    this.clearSpaceFor(vehicle);
    onSettled?.();
   }
   return true;
  };
 }
 /** CCarCtrl::CreateCarForScript (0x431F80): the model loaded and the car set down where the script says, with
  * a z at or below the map's low limit dropped to the ground first, lifted off the base of its model, kept from
  * removal, engine off and abandoned. Unlike the traffic spawn it does not refuse a spot that is taken: the original
  * clears the space with CTheScripts::ClearSpaceForMissionEntity rather than declining to make the car. */
 async spawnScriptCar(modelId:number,position:{x:number;y:number;z:number},heading:number,takeComponents?:TakeVehicleExtraSlots,takePlate?:(()=>string|undefined)|null){
  // Capture the retained read before a same-tick MARK_MODEL_AS_NO_LONGER_NEEDED.
  const catalog=this.catalog??await this.catalogReady;
  const assets=await loadFixedWorldCar(catalog,{modelId,primaryColor:-1,secondaryColor:-1,plateRegion:nativeWeatherRegion(this.sim.player.position.x,-this.sim.player.position.z),raining:this.raining?.()??false,playerColours:this.playerColours()});
  if(this.disposed)return undefined;
  const ground=this.scriptSpawnGround(position),offset=-assets.collision.bounds.min[2];
  const at={...position,y:ground.height+offset};
  // CreateCarForScript's CTheScripts::ClearSpaceForMissionEntity: SWEET1 makes Sweet's Greenwood where his switched-off
  // generator's own Greenwood stands, 10.2 units from the centre of its CLEAR_AREA of 10, and the two were forced apart
  // into the side yard.
  // CreateCarForScript sets no clump alpha: only CCarGenerator starts its car at 0 and fades it in. Faded, INTRO's
  // police car stood half-seen while its collision streamed in and then snapped solid.
  this.installCustomPlate(assets,takePlate);
  const car=new WorldCar(this.sim,this.scene,assets,at,this.road,heading,takeComponents);
  car.otherCar=handle=>this.carByBody(handle);car.otherVehicle=handle=>this.vehicleByBody(handle);
  car.playerVehicle=()=>this.occupied;car.playerBikeBody=()=>this.occupiedBike?.body.handle;car.waterLevel=this.waterLevel;
  // vehicleFlags.bIsLocked, which keeps the car from being removed (missionCar), and STATUS_ABANDONED: nobody drives
  // it. Its doors (m_nDoorLock) are left as they are, CARLOCK_UNLOCKED, for LOCK_CAR_DOORS to change.
  car.missionCar=true;
  if(position.y>MAP_Z_LOW_LIMIT)car.waitForCollision(false);
  this.clearScriptSpawnSpace(car,ground.deferred,offset);
  this.trackCar(car);return car;
 }
 /** CCarCtrl::CreateCarForScript for any vehicle the script names: a bike, boat, plane or helicopter goes through
  * its own class, set down the same way as a car (a point at or below the map's low limit dropped to the ground,
  * then lifted off the base of its model) and kept as the mission's. Other kinds (trains are made by
  * CREATE_MISSION_TRAIN) are not built. */
 async spawnScriptVehicle(modelId:number,position:{x:number;y:number;z:number},heading:number,takeComponents?:TakeVehicleExtraSlots,takePlate?:(()=>string|undefined)|null){
  const catalog=this.catalog??await this.catalogReady,definition=catalog.definitions.find(v=>v.id===modelId);
  if(!definition||!(PLAYABLE_BIKES[modelId]||PLAYABLE_BOATS[modelId]||PLAYABLE_PLANES[modelId]))return this.spawnScriptCar(modelId,position,heading,takeComponents,takePlate);
  const assets=PLAYABLE_BIKES[modelId]?await loadFixedWorldBike(catalog,{modelId,primaryColor:-1,secondaryColor:-1}):await catalog.load(modelId);
  if(this.disposed)return undefined;
  const bounds=assets.collision?.bounds;if(!bounds)return undefined;
  const ground=this.scriptSpawnGround(position);
  // CreateCarForScript: ClearSpaceForMissionEntity for a bike, boat or aircraft too.
  if(takeComponents&&vehicleExtraFrames(assets.model.frames).length)takeComponents();
  this.installCustomPlate(assets,takePlate);
  if(PLAYABLE_BIKES[modelId]){
   const b=assets as Awaited<ReturnType<typeof loadFixedWorldBike>>;
   const offset=-bikeRestBottom(b.model,b.wheelFrames,bounds.min[2],b.vehicle.frontWheelSize,b.vehicle.rearWheelSize);
   const bike=new WorldBike(this.sim,this.scene,b,{...position,y:ground.height+offset},heading,this.road);
   bike.missionCar=true;bike.waterLevel=this.waterLevel;
   this.clearScriptSpawnSpace(bike,ground.deferred,offset);this.bikes.add(bike);return bike;
  }
  const colours=rotatedColours(catalog,assets.vehicle.model);
  if(PLAYABLE_BOATS[modelId]){
   const offset=-bounds.min[2];
   const boat=new WorldBoat(this.sim,this.scene,assets as ConstructorParameters<typeof WorldBoat>[2],{...position,y:ground.height+offset},heading,colours);
   boat.waterLevel=this.waterLevel;boat.missionCar=true;
   this.clearScriptSpawnSpace(boat,ground.deferred,offset);this.boats.add(boat);return boat;
  }
  const offset=aircraftBaseOffset(assets.model.frames,bounds.min[2],assets.handling.values.suspensionLowerLimit,assets.vehicle.frontWheelSize,assets.vehicle.type==='plane');
  const plane=new WorldPlane(this.sim,this.scene,assets as ConstructorParameters<typeof WorldPlane>[2],{...position,y:ground.height+offset},heading,colours);
  plane.waterLevel=this.waterLevel;plane.missionCar=true;
  this.clearScriptSpawnSpace(plane,ground.deferred,offset);this.planes.add(plane);return plane;
 }
 /** The shop previews the same palette entries that are applied to each car. */
 paintGrid(){return this.catalog?carPaintGrid(this.catalog.colors.palette):[];}
 paintColour(index:number){return this.catalog&&carPaintRgb(this.catalog.colors.palette,index);}
 /** CHANGE_CAR_COLOUR and SET_EXTRA_CAR_COLOURS each write one pair. */
 recolourCar(car:WorldCar,primary:number,secondary:number,first:0|2=0){
  return this.paintCar(car,[primary,secondary],first);
 }
 /** A Pay 'n' Spray's new paint (CGarage::Update's respray, iOS 0x1001b4c30): ChooseVehicleColour once, and the car
  * takes the colours when any of its four differs. (re3's III and VC case asked again up to ten times for new main
  * colours; SA does not.) True when they changed. */
 resprayCar(car:WorldCar){
  const catalog=this.catalog;if(!catalog)return false;
  const model=car.assets.vehicle.model,count=carColorVariationCount(catalog.colors,model),before=car.assets.colourIndices;
  const variation=count?catalog.colourRotation.choose(model,count):0,chosen=chooseVehicleColors(catalog.colors,model,variation);
  const changed=!before||chosen.indices.some((index,i)=>index!==before[i]);
  if(!changed)return false;
  car.assets.colors=chosen.colors;car.assets.colourIndices=chosen.indices;car.assets.colourVariation=variation;car.car.setColors(chosen.colors);
  return true;
 }
 /** CStoredCar::RestoreCar (iOS 0x1001b7f20): a hideout's kept car or bike made again where it stood, at its stored
  * place and turn, with no ClearSpaceForMissionEntity (it is not a script's), RANDOM_VEHICLE and abandoned, its paint
  * back. Undefined once the fleet is gone or for a boat or aircraft (no hideout keeps one). */
 async restoreStoredVehicle(stored:Pick<StoredCar,'model'|'colours'|'components'>,at:{x:number;y:number;z:number},rotation:{x:number;y:number;z:number;w:number},placeOnRoad=false){
  const {model:modelId,colours,components}=stored;
  const catalog=await this.catalogReady;
  if(PLAYABLE_BOATS[modelId]||PLAYABLE_PLANES[modelId]||!catalog.definitions.some(v=>v.id===modelId))return undefined;
  let vehicle:WorldCar|WorldBike;
  if(PLAYABLE_BIKES[modelId]){
   const paint=colours[0]>=0&&colours[1]>=0&&catalog.colors.palette[colours[0]]&&catalog.colors.palette[colours[1]];
   const assets=await loadFixedWorldBike(catalog,{modelId,primaryColor:paint?colours[0]:-1,secondaryColor:paint?colours[1]:-1});
   if(this.disposed)return undefined;
   this.installCustomPlate(assets);
   const bike=new WorldBike(this.sim,this.scene,assets,at,0,this.road);bike.waterLevel=this.waterLevel;this.bikes.add(bike);vehicle=bike;
  }else{
   const assets=await loadFixedWorldCar(catalog,{modelId,primaryColor:-1,secondaryColor:-1,plateRegion:nativeWeatherRegion(at.x,-at.z),raining:this.raining?.()??false,playerColours:this.playerColours()});
   if(this.disposed)return undefined;
   assets.componentsToUse=components;
   this.installCustomPlate(assets);
   const car=new WorldCar(this.sim,this.scene,assets,at,this.road,0);
   car.otherCar=handle=>this.carByBody(handle);car.otherVehicle=handle=>this.vehicleByBody(handle);
   car.playerVehicle=()=>this.occupied;car.playerBikeBody=()=>this.occupiedBike?.body.handle;car.waterLevel=this.waterLevel;
   // An impound's car waits for the floor under it and is then set on it, looked for from two units up (not from the
   // sky: the impounds lie under buildings).
   car.driverless=true;car.waitForCollision(placeOnRoad,false,placeOnRoad?at.y+2:undefined);this.trackCar(car);this.paintCar(car,colours);vehicle=car;
  }
  // An impound's car is set on its wheels (CAutomobile and CBike::PlaceOnRoadProperly): the ground under its middle,
  // looked for from two units up, under the base of its model.
  if(placeOnRoad){
   const hit=this.sim.world.castRay(new RAPIER.Ray({x:at.x,y:at.y+2,z:at.z},{x:0,y:-1,z:0}),20,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
   const lift=vehicle instanceof WorldCar?-vehicle.assets.collision.bounds.min[2]:vehicle.baseOffset;
   if(hit)at={...at,y:at.y+2-hit.timeOfImpact+lift};
  }
  vehicle.car.body.setTranslation(at,true);vehicle.car.body.setRotation(rotation,true);
  return vehicle;
 }
 /** The paintjob textures the cars wear, held while worn; each material's own texture, to put back. */
 private readonly remapPool=new TexturePool();
 private readonly remapped=new WeakMap<WorldCar,{texture:ModelTexture;map:unknown}>();
 private readonly remapOriginals=new WeakMap<object,unknown>();
 /** CVehicle::SetRemap (iOS 0x1004763c4) and CVehicle::PreRender's remap: the model's paintjob `index` (-1, or one
  * past its remaps, takes it off), its dictionary read and its texture put on every remappable material
  * (SetEditableMaterialsCB), the primary colour then white unless bDontSetColourWhenRemapping (not kept here).
  * GetRemapIndex answers the new index at once rather than once the dictionary has loaded. */
 setRemap(car:WorldCar,index:number){
  const catalog=this.catalog;if(!catalog)return;
  const name=remapName(catalog.upgrades.remapsOf(car.assets.vehicle.model),index);
  car.paintjob=name?index:-1;
  if(!name){this.applyRemap(car,undefined);return;}
  void catalog.upgrades.remapTexture(name).then(texture=>{
   if(car.disposed||car.paintjob!==index||!texture)return;
   this.applyRemap(car,texture);
   const indices=car.assets.colourIndices;if(indices)this.paintCar(car,remapColours(indices));
  }).catch(()=>{});
 }
 private applyRemap(car:WorldCar,texture:ModelTexture|undefined){
  const before=this.remapped.get(car);if(before?.texture===texture)return;
  const map=texture?this.remapPool.acquire(texture):undefined;
  this.remapMaterials(car,map);
  if(before)this.remapPool.release(before.texture);
  if(!texture){this.remapped.delete(car);return;}
  if(!before)car.whenDisposed(()=>{const worn=this.remapped.get(car);if(worn){this.remapPool.release(worn.texture);this.remapped.delete(car);}});
  this.remapped.set(car,{texture,map});
 }
 /** SetEditableMaterialsCB over the whole clump, the car's own atomics and its tuning parts: the remap texture on every
  * remappable material, or each one's own back. */
 private remapMaterials(car:WorldCar,map:unknown){
  for(const binding of car.car.materialBindings?.()??[]){
   if(!isRemapMaterial(binding.source.texture,binding.texture?.sourceDictionary))continue;
   const material=binding.material as {map:unknown};
   if(!this.remapOriginals.has(material))this.remapOriginals.set(material,material.map);
   material.map=map??this.remapOriginals.get(material)??null;
  }
 }
 /** The tuning parts drawn on each car, by upgrade model id: the frame they stand at (an upgrade position, or the
  * component they replace), and the calls that take them off once drawn (a part still being read is cancelled). */
 private readonly drawnParts=new WeakMap<WorldCar,Map<number,{frame:string;removes:(()=>void)[];cancelled?:boolean}>>();
 /** CVehicle::AddVehicleUpgrade's drawing (iOS 0x100480908): the upgrade, and the other half of a linked pair
  * (CLinkedUpgradeList::FindOtherUpgrade). A chassis part is drawn by CVehicle::AddUpgrade (0x100480f70) at the car's
  * upgrade position, which first takes off whatever part stood there (RemoveUpgradeCB, by position); a dummy part
  * (bUsesVehDummy) by 0x100480d44 in place of the component its CarMod names, whose own atomics (and an earlier
  * part's) it destroys, with a second, mirrored exhaust on a double-exhaust model. Nothing for a car without the
  * position or component, for the hydraulics or stereo, or (not yet) for wheels. */
 drawUpgradePart(car:WorldCar,id:number){
  const catalog=this.catalog;if(!catalog)return;
  for(const model of this.withLinkedUpgrade(id)){
   const place=catalog.upgrades.placeOf(model),replace=!!place?.dummy,wheels=replace&&place!.place===WHEEL_NODE;
   // A wheel set stands at the four wheel frames, which it takes as one position.
   const frame=wheels?'wheels':replace?REPLACED_COMPONENT_FRAMES[place!.place]:upgradePositionFrame(place);
   const frames=wheels?Object.values(car.car.wheelFrameNames()).filter(name=>name&&car.car.hasFrame(name)):frame?[frame]:[];
   if(!frame||!frames.length||!wheels&&!car.car.hasFrame(frame))continue;
   let drawn=this.drawnParts.get(car);if(!drawn){drawn=new Map();this.drawnParts.set(car,drawn);}
   for(const [fitted,part] of drawn)if(part.frame===frame){for(const remove of part.removes)remove();part.cancelled=true;drawn.delete(fitted);}
   const part:{frame:string;removes:(()=>void)[];cancelled?:boolean}={frame,removes:[]};drawn.set(model,part);
   // CVehicle::AddVehicleUpgrade: upgrade wheels are unit wheels, m_fWheelScale the front wheel size scaling them.
   if(wheels){car.wheelScale=car.assets.vehicle.frontWheelSize??1;this.applyWheelScales(car);}
   // DOUBLE_EXHAUST (the handling's model flag 0x2000): the exhaust once more on a frame of its own, at -2 times the
   // exhaust frame's x, which puts it on the other side.
   const copies:{replace:boolean;offsetX?:number;damagedFrame?:string}[]=[{replace,damagedFrame:replace?undefined:damagedPositionFrame(place)}];
   if(replace&&place!.place===EXHAUST_NODE&&car.modelFlags&MODEL_FLAG.doubleExhaust){const x=car.car.nativeFramePosition(frame)?.x;if(x!==undefined)copies.push({replace:false,offsetX:-2*x});}
   // The iOS plate pass keeps the fitted foreground and replaces `carpback` placeholders. A stock background
   // already carries the name `plateback1..3`, so it stays the same when a part is fitted or removed.
   const plate=car.assets.plate&&(frame==='bump_front_dummy'||frame==='bump_rear_dummy')&&car.assets.textures;
   const plateBack=plate?catalog.plateBackground(this.plateWeatherRegion?.()??nativeWeatherRegion(this.sim.player.position.x,-this.sim.player.position.z),this.customPlateDesign?.(car.modelId)):undefined;
   void catalog.upgrades.partAsset(model).then(asset=>{
    if(!asset||part.cancelled||car.disposed)return;
    const textures=plate?asset.textures.map(texture=>{
     switch(texture.name.toLowerCase()){
      case 'carplate':return plate.find(t=>t.name==='carplate')??texture;
      case 'carpback':return plateBack??texture;
      default:return texture;
     }
    }):asset.textures;
    if(wheels)for(const name of frames){const remove=car.car.attachPart(asset.model,textures,name,{replace:true,everyDetail:true});if(remove)part.removes.push(remove);}
    else for(const copy of copies){const remove=car.car.attachPart(asset.model,textures,frame,copy);if(remove)part.removes.push(remove);}
    // A paintjob worn reaches the part's remappable materials too.
    const worn=this.remapped.get(car);if(worn)this.remapMaterials(car,worn.map);
   }).catch(()=>{});
  }
 }
 /** CVehicle::RemoveVehicleUpgrade's drawing: the part, and the other half of its pair, taken off (a replaced
  * component's own atomics shown again). */
 removeUpgradePart(car:WorldCar,id:number){
  const drawn=this.drawnParts.get(car);if(!drawn)return;
  for(const model of this.withLinkedUpgrade(id)){
   const part=drawn.get(model);if(!part)continue;for(const remove of part.removes)remove();part.cancelled=true;drawn.delete(model);
   // RemoveVehicleUpgrade (0x100481218): the car's own wheels back at m_fWheelScale 1.
   if(part.frame==='wheels'){car.wheelScale=1;this.applyWheelScales(car);}
  }
 }
 /** The car's wheel frames to its m_fWheelScale (CAutomobile::PreRender, nativeWheelScale). */
 private applyWheelScales(car:WorldCar){car.car.setWheelScale?.(car.wheelScale);}
 /** The tuning parts drawn on a car, by upgrade model id. */
 drawnUpgradeParts(car:WorldCar){return [...(this.drawnParts.get(car)?.keys()??[])];}
 private withLinkedUpgrade(id:number){
  const otherId=this.catalog?.upgrades.linkedPart(id);
  return otherId!==undefined?[id,otherId]:[id];
 }
 /** Keep the script indices and displayed paint in sync. Missing or invalid
  * entries leave the old colour intact, including during a partial repaint. */
 paintCar(car:WorldCar,indices:readonly number[],first:0|2=0){
  const palette=this.catalog?.colors.palette,colors=car.assets.colors;if(!palette||!colors)return false;
  const rows:[...typeof colors]=[...colors];
  const before=car.assets.colourIndices,kept=before&&[...before] as [number,number,number,number];
  for(let i=0;i<indices.length&&first+i<4;i++){
   const rgb=carPaintRgb(palette,indices[i]);if(!rgb)continue;
   rows[first+i]=[...rgb];
   if(kept)kept[first+i]=indices[i];
  }
  if(kept)car.assets.colourIndices=kept;
  car.assets.colors=rows;car.car.setColors(rows);return true;
 }
 /** CWorld::UseDetonator's vehicle pass (0x5660B0) for the player: every car carrying a sticky bomb he had fitted
  * loses it and blows up half a second on, his doing. */
 useDetonator(){for(const car of this.cars)if(car.bombInstalledByPlayer&&detonateStickyBomb(car))car.bombDetonatedByPlayer=true;}
 /** CWorld::Remove of a vehicle the streamer or a generator may own, as the area clears take one. */
 removeVehicle(vehicle:FleetVehicle){
  if(vehicle instanceof WorldTrain){if(this.trains.has(vehicle))this.removeTrainCarriage(vehicle);return;}
  this.vehiclesOfInterest.remove(vehicle);
  if(vehicle instanceof WorldPlane){if(this.planes.has(vehicle))this.removePlane(vehicle);return;}
  if(this.remoteVehicle===vehicle)this.setRemoteVehicle(undefined);
  if(vehicle instanceof WorldCar){
   if(this.cars.delete(vehicle)){this.generated.delete(vehicle);this.driven.delete(vehicle);this.carParkCars.delete(vehicle);vehicle.dispose();}
   return;
  }
  const removed=vehicle instanceof WorldBike?this.bikes.delete(vehicle):this.boats.delete(vehicle);
  if(removed){this.generated.delete(vehicle);if(vehicle instanceof WorldBike)this.carParkCars.delete(vehicle);vehicle.dispose();}
 }
 /** Takes an aircraft out of the world. A generator's own aircraft frees its generator to make another (CCarGenerator
  * finds its vehicle handle gone from the pool). */
 removePlane(plane:WorldPlane){
  if(this.remoteVehicle===plane)this.setRemoteVehicle(undefined);
  // The player still in the getout is set down where it ends (his collider back on) before the aircraft goes.
  plane.cancelEntry();plane.dispose();this.planes.delete(plane);
  this.generated.delete(plane);
 }
 /** CCheat::VehicleCheat (0x43A0B0): the model loaded and set down its bounding radius + 2 ahead of the player (renderer
  * position, heading), turned to face across the player's path (m_fCurrentRotation + π/2), abandoned and unlocked.
  * Aircraft go through spawnPlane. CTheScripts::ClearSpaceForMissionEntity removes deletable vehicles and pedestrians
  * whose collision models intersect the new vehicle. */
 async spawnCheatVehicle(modelId:number,player:{x:number;y:number;z:number},heading:number){
  try{return await this.placeCheatVehicle(modelId,player,heading);}
  catch(error){this.failures.set(`cheat:${modelId}`,error instanceof Error?error.message:String(error));return undefined;}
 }
 private async placeCheatVehicle(modelId:number,player:{x:number;y:number;z:number},heading:number){
  const catalog=await this.catalogReady,forward={x:Math.sin(heading),z:Math.cos(heading)},rotZ=heading+Math.PI*1.5;
  if(PLAYABLE_PLANES[modelId]){
   const assets=await catalog.load(modelId),d=(assets.collision?.bounds.radius??0)+2;
   const plane=await this.spawnPlane(modelId,player.x+forward.x*d,player.z+forward.z*d,rotZ);
   if(plane)this.clearSpaceFor(plane);
   return plane;
  }
  if(PLAYABLE_BIKES[modelId]){
   const assets=await loadFixedWorldBike(catalog,{modelId,primaryColor:-1,secondaryColor:-1});
   if(this.disposed)throw new Error('World fleet disposed.');
   const model=assets.collision,bottom=bikeRestBottom(assets.model,assets.wheelFrames,model.bounds.min[2],assets.vehicle.frontWheelSize,assets.vehicle.rearWheelSize);
   const ground=this.cheatRoadPosition(player,heading,model,bottom,(x,z)=>this.groundNear(x,z,player.y));
   if(!ground)throw new Error('No bike terrain near the spawn.');
   return this.placeBikeOnGround(assets,ground,rotZ,bottom);
  }
  const assets=await loadFixedWorldCar(catalog,{modelId,primaryColor:-1,secondaryColor:-1,plateRegion:nativeWeatherRegion(this.sim.player.position.x,-this.sim.player.position.z),raining:this.raining?.()??false,playerColours:this.playerColours()});
  if(this.disposed)throw new Error('World fleet disposed.');
  const model=assets.collision,bottom=model.bounds.min[2];
  const ground=this.cheatRoadPosition(player,heading,model,bottom,(x,z)=>this.spawnSurface(x,player.y+4,z,10)??this.groundNear(x,z,player.y));
  if(!ground)return undefined;
  const at={...ground,y:ground.y-bottom+.1};
  // CCheat::VehicleCheat sets no clump alpha either.
  this.installCustomPlate(assets);
  const car=new WorldCar(this.sim,this.scene,assets,at,this.road,rotZ);car.otherCar=handle=>this.carByBody(handle);car.otherVehicle=handle=>this.vehicleByBody(handle);
  // CCheat::VehicleCheat leaves it STATUS_ABANDONED, as CCarGenerator does its parked cars.
  car.driverless=true;car.playerVehicle=()=>this.occupied;car.playerBikeBody=()=>this.occupiedBike?.body.handle;car.waterLevel=this.waterLevel;
  this.clearSpaceFor(car);this.trackCar(car);return car;
 }
 /** Try the authored placement first, then nearby positions where the vehicle fits on the ground. */
 private cheatRoadPosition(player:{x:number;z:number},heading:number,model:ColModel,bottom:number,groundAt:(x:number,z:number)=>number|undefined){
  const fits=vehicleFitsStaticSpawn(this.sim.world,model,heading+Math.PI*1.5);
  for(const spacing of [2,4,6]){
   const distance=model.bounds.radius+spacing;
   for(const turn of CHEAT_ROAD_TURNS){
    const angle=heading+turn,x=player.x+Math.sin(angle)*distance,z=player.z+Math.cos(angle)*distance,y=groundAt(x,z);
    if(y!==undefined&&fits({x,y:y-bottom+.1,z}))return {x,y,z};
   }
  }
 }
 /** Removes a street ped by its collider handle (CPopulation::RemovePed for ClearSpaceForMissionEntity). */
 clearPed?:(colliderHandle:number)=>boolean;
 canClearPed?:(colliderHandle:number)=>boolean;
 /** Roadblock clearance only reserves space for at most two existing entities.
  * Query the placement's actual rotated bounds rather than the generic traffic footprint. */
 clearRoadblockSpace(position:RAPIER.Vector,heading:number,bounds:ColModel['bounds'],options:RoadblockClearance,roll=0){
  const {min,max}=bounds,rotation=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),heading);
  if(roll)rotation.multiply(new Quaternion().setFromAxisAngle(new Vector3(0,0,1),roll));
  const center=new Vector3((min[0]+max[0])/2,(min[2]+max[2])/2,-(min[1]+max[1])/2).applyQuaternion(rotation).add(position);
  const shape=new RAPIER.Cuboid((max[0]-min[0])/2,Math.max(.01,(max[2]-min[2])/2-.03),(max[1]-min[1])/2);
  const inverse=rotation.clone().invert();
  const cornerA=new Vector3(min[0],min[2],-min[1]).applyQuaternion(inverse).add(position);
  const cornerB=new Vector3(max[0],max[2],-max[1]).applyQuaternion(inverse).add(position);
  const inside=(p:RAPIER.Vector,r:number)=>p.x+r>=cornerA.x&&p.x-r<=cornerB.x&&p.y+r>=cornerA.y&&p.y-r<=cornerB.y&&p.z+r>=cornerB.z&&p.z-r<=cornerA.z;
  const vehicles=new Set<number>();
  const overlaps=new Map<string,{category:number;x:number;y:number;order:number;remove:(()=>void)|false|null}>();
  const scan=repeatSectorSearch({minX:cornerA.x,minY:-cornerA.z,maxX:cornerB.x,maxY:-cornerB.z});
  const add=(key:string,category:number,p:RAPIER.Vector,r:number,remove:(()=>void)|false|null,sectorBounds?:ObjectSectorBounds)=>{
   const native={x:p.x,y:-p.z,z:p.y};
   const sector=scan(native,sectorBounds??{minX:native.x-r,minY:native.y-r,maxX:native.x+r,maxY:native.y+r});
   if(sector)overlaps.set(key,{...sector,category,order:overlaps.size,remove});
  };
  const boundCentre=new Vector3();
  // FindObjectsIntersectingCube tests the COL radius about the entity origin, not its physical collision shapes.
  for(const {vehicle} of this.nativeVehicles()){
   const body=vehicle.car.body;
   if(!body.isValid())continue;
   const id=body.handle;vehicles.add(id);
   const p=body.translation(),{radius,center:local}=vehicleCollision(vehicle).bounds;
   if(!inside(p,radius))continue;
   const [cx,cy,cz]=local;
   boundCentre.set(cx,cz,-cy).applyQuaternion(new Quaternion().copy(body.rotation())).add(p);
   const protectedVehicle=vehicle.missionCar||vehicle.occupied||'playersVehicle' in vehicle&&vehicle.playersVehicle
    ||vehicle instanceof WorldPlane&&vehicle.entryBusy||this.vehicleClearanceProtected?.(vehicle);
   add(`body:${id}`,0,boundCentre,radius,protectedVehicle?false:options.keepVehicle(vehicle)?null:()=>this.removeVehicle(vehicle));
   if(overlaps.size>2)return false;
  }
  for(const {handle,position} of this.roadblockPeds?.()??[]){
   if(!inside(position,PED_BOUND_RADIUS))continue;
   add(`ped:${handle}`,1,position,PED_BOUND_RADIUS,handle!==this.sim.playerCollider.handle&&this.canClearPed?.(handle)?()=>this.clearPed?.(handle):false);
   if(overlaps.size>2)return false;
  }
  const props=new Set<number>();
  for(const {key,bodyHandle,position,radius,sectorBounds} of this.roadblockObjects?.()??[]){
   if(bodyHandle!==undefined)props.add(bodyHandle);
   if(!inside(position,radius))continue;
   add(key,2,position,radius,false,sectorBounds);
   if(overlaps.size>2)return false;
  }
  for(const {bodyHandle,position,radius,remove,sectorBounds} of options.temporaryObjects?.()??[]){
   props.add(bodyHandle);
   if(!inside(position,radius))continue;
   add(`body:${bodyHandle}`,2,position,radius,remove,sectorBounds);
   if(overlaps.size>2)return false;
  }
  this.sim.world.intersectionsWithShape(center,rotation,shape,collider=>{
   // FindObjectsIntersectingCube scans vehicles, peds and objects, not buildings or dummies.
   if(collider.solverGroups()===PED_SOLVER_GROUPS||this.isRoadblockMapGeometry?.(collider))return true;
   const body=collider.parent(),id=body?.handle??collider.handle;
   const key=`${body?'body':'collider'}:${id}`;
   if(overlaps.has(key)||body&&(vehicles.has(id)||props.has(id)))return true;
   add(key,2,collider.translation(),0,false);
   return overlaps.size<=2;
  },RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
  if(overlaps.size>2)return false;
  // Each repeat-sector list is visited newest-first; provider order stands in for native insertion.
  for(const {remove} of [...overlaps.values()].sort((a,b)=>a.y-b.y||a.x-b.x||a.category-b.category||b.order-a.order)){
   if(remove===false)return false;
   remove?.();
  }
  return true;
 }
 /** Dev: the last clearSpaceFor result. */
 lastClear?:{cars:number;peds:number;center:RAPIER.Vector;half:RAPIER.Vector};
 /** Seated mission peds and unfinished enter/leave tasks are tracked by the host. */
 vehicleClearanceProtected?:(vehicle:FleetVehicle)=>boolean;
 /** CTheScripts::ClearSpaceForMissionEntity (iOS 0x1001dfb5c) gathers candidates around the requested point,
  * then tests the entities' current collision models with suspension lines disabled. */
 clearSpaceFor(entity:FleetVehicle|RAPIER.RigidBody,point?:RAPIER.Vector){
  const owner='car' in entity?entity:undefined,source='car' in entity?entity.car.body:entity;
  const origin=source.translation(),center=point??origin,radius=(owner&&vehicleCollision(owner)?.bounds.radius)??PED_BOUND_RADIUS;
  const half={x:radius,y:radius,z:radius},vehicles=new Map<number,FleetVehicle>();
  for(const {vehicle} of this.nativeVehicles())vehicles.set(vehicle.car.body.handle,vehicle);
  const candidates=new Map<number,{body:RAPIER.RigidBody;vehicle?:FleetVehicle;ped?:RAPIER.Collider}>();
  const offset=new Vector3();
  this.sim.world.collidersWithAabbIntersectingAabb(center,half,collider=>{
   const body=collider.parent();
   if(!body||candidates.has(body.handle)||collider.isSensor())return true;
   const vehicle=vehicles.get(body.handle);
   const ped=collider.solverGroups()===PED_SOLVER_GROUPS?collider:undefined;
   if(!vehicle&&!ped)return true;
   const bounds=vehicle&&vehicleCollision(vehicle)?.bounds;
   const [x,y,z]=bounds?.center??[0,0,0];
   offset.set(x,z,-y).applyQuaternion(body.rotation()).add(body.translation());
   if(offset.distanceToSquared(center)>=(radius+(bounds?.radius??PED_BOUND_RADIUS))**2)return true;
   candidates.set(body.handle,{body,vehicle,ped});
   return candidates.size<MISSION_CLEAR_LIMIT;
  });
  const rotation=new Quaternion().copy(source.rotation()),parts=[];
  for(let i=0;candidates.size>0&&i<source.numColliders();i++){
   const collider=source.collider(i);
   if(collider.isSensor()||owner instanceof WorldBike&&owner.isTyreCollider(collider.handle))continue;
   const localPosition=collider.translationWrtParent(),localRotation=collider.rotationWrtParent();
   if(!localPosition||!localRotation)continue;
   const position=new Vector3().copy(localPosition).applyQuaternion(rotation).add(origin);
   parts.push({shape:collider.shape,position,rotation:new Quaternion().copy(localRotation).premultiply(rotation),
    spherical:collider.shapeType()===RAPIER.ShapeType.Ball||!owner});
  }
  let cars=0,peds=0;
  for(const {body,vehicle,ped} of candidates.values()){
   if(body.handle===source.handle||ped?.handle===this.sim.playerCollider.handle)continue;
   if(vehicle&&(vehicle.missionCar||vehicle.occupied||'playersVehicle' in vehicle&&vehicle.playersVehicle
    ||vehicle instanceof WorldPlane&&vehicle.entryBusy||this.vehicleClearanceProtected?.(vehicle)))continue;
   for(let i=0;i<body.numColliders();i++){
    const collider=body.collider(i);
    if(collider.isSensor()||vehicle instanceof WorldBike&&vehicle.isTyreCollider(collider.handle))continue;
    // The native model test pairs either model's spheres with the other model's spheres, boxes and triangles.
    const spherical=collider.shapeType()===RAPIER.ShapeType.Ball||!!ped;
    if(!parts.some(part=>(part.spherical||spherical)&&collider.intersectsShape(part.shape,part.position,part.rotation)))continue;
    if(vehicle){this.removeVehicle(vehicle);cars++;}
    else if(ped&&this.clearPed?.(ped.handle))peds++;
    break;
   }
  }
  // A generator car still loading onto the spot would have been there, and removed, in the original.
  if(!point)this.clearPendingGenerators(at=>Math.hypot(at.x-center.x,at.z-center.z)<radius+2);
  this.lastClear={cars,peds,center,half};
  return this.lastClear;
 }
 /** CGarages::IsPointWithinHideOutGarage for a car's spot, in browser coordinates. */
 insideHideOutGarage?:(at:{x:number;y:number;z:number})=>boolean;
 /** Keep pending placements in the same coordinate system as live vehicles.
  * The active generator list can change before a model finishes loading. */
 private clearPendingGenerators(contains:(at:{x:number;y:number;z:number})=>boolean){
  for(const pending of this.pendingGenerators.values()){
   const [x,y,z]=pending.record.position;
   if(contains({x,y:z,z:-y}))pending.cleared=true;
  }
 }
 /** CWorld::ClearExcitingStuffFromArea preserves cars in safehouse garages. */
 clearCarsInArea(point:{x:number;z:number},radius:number){
  return this.clearVehiclesMatching(at=>Math.hypot(at.x-point.x,at.z-point.z)<radius,true);
 }
 /** CWorld::ClearCarsFromArea (CLEAR_AREA_OF_CARS), in renderer coordinates. */
 clearCarsInBox(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number}){
  const lo={x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),z:Math.min(a.z,b.z)},hi={x:Math.max(a.x,b.x),y:Math.max(a.y,b.y),z:Math.max(a.z,b.z)};
  return this.clearVehiclesMatching(at=>at.x>=lo.x&&at.x<=hi.x&&at.y>=lo.y&&at.y<=hi.y&&at.z>=lo.z&&at.z<=hi.z,false);
 }
 private clearVehiclesMatching(contains:(at:{x:number;y:number;z:number})=>boolean,keepGarages:boolean){
  this.clearPendingGenerators(contains);
  let removed=0;
  for(const pool of [this.cars,this.bikes,this.boats,this.planes]){
   for(const vehicle of pool){
    if(vehicle.occupied||vehicle.missionCar||vehicle.disposed)continue;
    if(vehicle instanceof WorldPlane&&vehicle.entryBusy)continue;
    const at=vehicle.car.body.translation();
    if(!contains(at))continue;
    if(vehicle instanceof WorldCar&&(vehicle.locked||keepGarages&&this.insideHideOutGarage?.(at)))continue;
    if(vehicle instanceof WorldCar||vehicle instanceof WorldBike)this.impoundIfInteresting(vehicle);
    this.removeVehicle(vehicle);
    removed++;
   }
  }
  return removed;
 }
 /** A generator whose own model is the hot-dog van made one (CCarGenerator::DoInternalProcessing adds its vendor). */
 onHotdogVan?:(car:WorldCar)=>void;
 removeTrafficCar(car:WorldCar){if(car.trafficOrigin&&this.cars.delete(car))car.dispose();}
 setGenerators(records:readonly WorldCarGenerator[]){this.records=records;}
  get entryPlane(){for(const plane of this.planes)if(plane.entryBusy)return plane;return undefined;}
  get occupiedPlane(){return this.planePool.occupied;}
  /** The nearest plane; `forEntry` passes over one a script took out of the player's consideration. */
  nearestPlane(forEntry=false){
    const occupied=this.occupiedPlane;
    if(occupied)return occupied;
    let best:WorldPlane|undefined;
    let bestDist=Infinity;
    for(const plane of this.planes){if(forEntry&&plane.consideredByPlayer===false)continue;const d=plane.distance();if(d<bestDist){bestDist=d;best=plane;}}
    return best;
  }
  async spawnPlane(modelId:number,x:number,z:number,heading:number,plateText?:string){
   const catalog=await this.catalogReady,assets=await catalog.load(modelId);if(this.disposed)throw new Error('World fleet disposed.');
   return this.installPlane(catalog,assets,x,z,heading,plateText);
  }
 private installPlane(catalog:Awaited<typeof this.catalogReady>,assets:Awaited<ReturnType<typeof catalog.load>>,x:number,z:number,heading:number,plateText?:string){
   // Direct collider queries also see terrain installed while the simulation is paused.
   const groundDistance=fixedGroundDistance(this.sim.world,x,z);
  if(groundDistance===undefined)throw new Error('No runway terrain beneath the plane.');
  if(!assets.collision)throw new Error('Missing plane collision.');
  this.installCustomPlate(assets,undefined,plateText);
  const plane=new WorldPlane(this.sim,this.scene,assets,{x,y:1000-groundDistance-assets.collision.bounds.min[2]+1,z},heading,rotatedColours(catalog,assets.vehicle.model));plane.waterLevel=this.waterLevel;this.planes.add(plane);return plane;
 }
  get occupied(){return this.carPool.occupied;}
  /** The car a snapshot id names ('starter', a generator id or `traffic:<handle>`). */
  carById(id:string){for(const car of this.cars)if(`handle:${car.car.body.handle}`===id||(this.generated.get(car)??(car.trafficOrigin?`traffic:${car.car.body.handle}`:'starter'))===id)return car;return undefined;}
  nearest(){
    const occupied=this.occupied;
    if(occupied)return occupied;
    let best:WorldCar|undefined;
    let bestDist=Infinity;
    for(const car of this.cars){const d=car.distance();if(d<bestDist){bestDist=d;best=car;}}
    return best;
  }
  get occupiedBoat(){return this.boatPool.occupied;}
  /** The nearest boat; `forEntry` passes over one a script took out of the player's consideration. */
  nearestBoat(forEntry=false){
    const occupied=this.occupiedBoat;
    if(occupied)return occupied;
    let best:WorldBoat|undefined;
    let bestDist=Infinity;
    for(const boat of this.boats){if(forEntry&&boat.consideredByPlayer===false)continue;const d=boat.distance();if(d<bestDist){bestDist=d;best=boat;}}
    return best;
  }
  get occupiedBike(){return this.bikePool.occupied;}
  /** The nearest bike; `forEntry` passes over one a script took out of the player's consideration, and `skip` over
   * any other the caller cannot board (a script ped's saddle), so a free bike parked beside a ridden one is found. */
  nearestBike(forEntry=false,skip?:(bike:WorldBike)=>boolean){
    const occupied=this.occupiedBike;
    if(occupied)return occupied;
    let best:WorldBike|undefined;
    let bestDist=Infinity;
    for(const bike of this.bikes){if(forEntry&&bike.consideredByPlayer===false||skip?.(bike))continue;const d=bike.distance();if(d<bestDist){bestDist=d;best=bike;}}
    return best;
  }
 /** CCarGenerator::DoInternalProcessing for a bike or boat record. A boat sits at the generator's own height (or the
  * ground under it when that is below the map), a bike on the ground ProcessVerticalLine finds a unit above the record
  * (from 1000 when the record is below the map); either turns to the record's angle in 256ths of a circle, and a spot
  * CheckForBlockage finds taken waits four more milliseconds, far from the player. */
 private async generateBikeOrBoat(record:WorldCarGenerator,groundAt:(record:WorldCarGenerator)=>RAPIER.RayColliderHit|null,now:number){
  const catalog=this.catalog!;
  const boat=!!PLAYABLE_BOATS[record.modelId],assets=boat?await catalog.load(record.modelId):await loadFixedWorldBike(catalog,record);
  if(!this.canPublishGenerator(record,now))return;
  const [x,nativeY,nativeZ]=record.position,z=-nativeY;
  if(!inGeneratorRange(this.sim.worldFocus,x,nativeZ,z,boat&&!!this.sphereVisible?.(x,nativeZ,z)))return;
  const bounds=assets.collision?.bounds;if(!bounds)throw new Error('Generated vehicle has no collision bounds.');
  if(this.blocked(record.position,bounds)){const state=this.generatorState.get(record.id)??{nextGen:0,waitFar:false};this.generatorState.set(record.id,{nextGen:state.nextGen+4,waitFar:true});return;}
  const angle=Math.trunc(record.angle*256/(Math.PI*2))*Math.PI*2/256;
  let base:number;
  if(boat&&nativeZ>-100)base=nativeZ;
  else{const hit=groundAt(record);if(!hit)return;base=(nativeZ>-100?nativeZ+1:1000)-hit.timeOfImpact;}
  // A bike stands on its tyres (CBike::PlaceOnRoadProperly), a boat on its collision bottom.
  const b=boat?undefined:assets as Awaited<ReturnType<typeof loadFixedWorldBike>>;
  const at={x,y:base-(b?bikeRestBottom(b.model,b.wheelFrames,bounds.min[2],b.vehicle.frontWheelSize,b.vehicle.rearWheelSize):bounds.min[2]),z};
  this.installCustomPlate(assets,undefined,record.plateText?.());
  const vehicle=boat?new WorldBoat(this.sim,this.scene,assets as ConstructorParameters<typeof WorldBoat>[2],at,angle,rotatedColours(catalog,assets.vehicle.model)):new WorldBike(this.sim,this.scene,assets as Awaited<ReturnType<typeof loadFixedWorldBike>>,at,angle,this.road);
  vehicle.waterLevel=this.waterLevel;if(vehicle instanceof WorldBoat)this.boats.add(vehicle);else this.bikes.add(vehicle);
  this.generated.set(vehicle,record.id);
 }
 /** Place a bike at a supplied point, on the surface near its reference height. */
 async spawnBike(modelId:number,x:number,z:number,heading:number,height?:number){
  const catalog=await this.catalogReady,assets=await loadFixedWorldBike(catalog,{modelId,primaryColor:-1,secondaryColor:-1});if(this.disposed)throw new Error('World fleet disposed.');
  const ground=this.groundNear(x,z,height);
  if(ground===undefined)throw new Error('No bike terrain beneath the spawn.');
  return this.placeBikeOnGround(assets,{x,y:ground,z},heading);
 }
 private placeBikeOnGround(assets:Awaited<ReturnType<typeof loadFixedWorldBike>>,ground:{x:number;y:number;z:number},heading:number,
  bottom=bikeRestBottom(assets.model,assets.wheelFrames,assets.collision.bounds.min[2],assets.vehicle.frontWheelSize,assets.vehicle.rearWheelSize)){
  const at={...ground,y:ground.y-bottom+.1};
  this.installCustomPlate(assets);
  const bike=new WorldBike(this.sim,this.scene,assets,at,heading,this.road);bike.waterLevel=this.waterLevel;this.clearSpaceFor(bike);this.bikes.add(bike);return bike;
 }
 private spawnSurface(x:number,y:number,z:number,length:number,direction=-1){
  const hit=this.sim.world.castRay(new RAPIER.Ray({x,y,z},{x:0,y:direction,z:0}),length,true,
   RAPIER.QueryFilterFlags.ONLY_FIXED|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
  // A solid ray starting inside a collider hits at zero, which does not identify a surface.
  return hit&&hit.timeOfImpact>0?y+direction*hit.timeOfImpact:undefined;
 }
 /** With a reference height, look for support within five units and confirm an upper hit from above. */
 private groundNear(x:number,z:number,height?:number){
  if(height===undefined)return this.spawnSurface(x,1000,z,2000);
  const below=this.spawnSurface(x,height+.05,z,5.05);
  const above=this.spawnSurface(x,height,z,Math.abs((below??height-5)-height),1);
  return above===undefined?below:this.spawnSurface(x,above+.05,z,.1)??below;
 }
 async spawnBoat(modelId:number,x:number,z:number,heading:number){
  const catalog=await this.catalogReady,assets=await catalog.load(modelId);if(this.disposed)throw new Error('World fleet disposed.');
  if(assets.vehicle.type!=='boat')throw new Error('Not a boat definition.');
  this.installCustomPlate(assets);
  const boat=new WorldBoat(this.sim,this.scene,assets,{x,y:1,z},heading,rotatedColours(catalog,assets.vehicle.model));boat.waterLevel=this.waterLevel;this.boats.add(boat);return boat;
 }
  snapshot(){return {lastClear:this.lastClear??null,gangCars:this.gangCars?.loaded??[],planes:[...this.planes].map(p=>p.snapshot()),boats:[...this.boats].map(b=>b.snapshot()),bikes:[...this.bikes].map(b=>b.snapshot()),zone:this.currentZone??null,records:this.records.length,pending:this.busy,failures:[...this.failures].map(([id,message])=>({id,message})),closeCounter:this.closeCounter,parkedLimit:parkedCarLimit(Math.floor(this.sim.timeMinutes/60)%24),cars:[...this.cars].map(car=>({handle:car.car.body.handle,plate:car.assets.plate??null,alarm:+car.alarm.toFixed(2),alarmArmed:car.alarmArmed,id:this.generated.get(car)??(car.trafficOrigin?`traffic:${car.car.body.handle}`:'starter'),modelId:car.modelId,name:car.name,health:car.health,wrecked:car.wrecked,locked:car.locked,onFire:car.onFire,damage:{panels:[...car.damageState.panels],doors:[...car.damageState.doors]},autopilot:!!car.autopilot,occupied:car.occupied,position:{...car.car.body.translation()},heading:+(q=>Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.z*q.z)))(car.car.body.rotation()).toFixed(3)}))};}
 /** CGame::CanSeeOutSideFromCurrArea: nothing generates inside an interior. */
 outside:()=>boolean=()=>true;
 /** TheCamera.IsSphereVisible for a boat generator's origin (browser coordinates), for the 240-unit visible range. */
 sphereVisible?:(x:number,y:number,z:number)=>boolean;
 update(now:number,cutscene=false){
  if(this.disposed||now<this.nextCheck)return;
  // Game timestamps are whole milliseconds. Four 30 Hz frames span
  // 133 or 134 ms. Requiring 133.33 ms sometimes skipped the fourth.
  this.nextCheck=now+Math.floor(GENERATOR_PROCESS_MS);
  const focus=this.sim.worldFocus,distanceToFocus=(vehicle:{car:{body:Pick<RAPIER.RigidBody,'translation'>}})=>{const p=vehicle.car.body.translation();return Math.hypot(p.x-focus.x,p.y-focus.y,p.z-focus.z);};
  // A car park's car the player has not taken goes far off as a generator's does (one he has taken is his to keep a while).
  for(const car of this.carParkCars){
   if(car.disposed||car.occupied||car instanceof WorldCar&&this.driven.has(car)){this.carParkCars.delete(car);continue;}
   const at=car.car.body.translation();
   if(distanceToFocus(car)>140&&!this.keepConvoyVehicle?.(car)&&this.canChangePopulation(at,6)){this.carParkCars.delete(car);this.removeVehicle(car);}
  }
  for(const [car,id] of this.generated){
   // CCarGenerator::Process: the player took the car, so the generator waits a minute and until he is far away.
   if(car.occupied||car.disposed){this.generated.delete(car);if(car.occupied){this.generatorState.set(id,{nextGen:(this.generatorState.get(id)?.nextGen??now)+GENERATOR_TAKEN_WAIT_MS,waitFar:true});this.randomModels.delete(id);}continue;}
   if(!(car instanceof WorldCar))continue;
   const at=car.car.body.translation();
   if(!inGeneratorRange(focus,at.x,at.y,at.z)&&!this.keepConvoyVehicle?.(car)&&this.canChangePopulation(at,6))this.removeVehicle(car);
  }
  for(const car of this.cars)if(car.occupied&&!car.missionCar&&!car.trafficOrigin&&!this.generated.has(car))this.driven.set(car,now);
  for(const [car,last] of this.driven){
   if(car.disposed||!this.cars.has(car)||car.missionCar){this.driven.delete(car);continue;}
   if(!car.occupied&&now-last>VEHICLE_OF_INTEREST_MS&&distanceToFocus(car)>140&&!this.keepConvoyVehicle?.(car)&&this.canChangePopulation(car.car.body.translation(),6)){this.cars.delete(car);this.driven.delete(car);car.dispose();}
  }
  // CWorld::RemoveFallenCars (World.cpp:1341): a car through the map (MAP_Z_LOW_LIMIT) that a script made (and is not
  // burnt out) or that the player is in goes three units over the nearest pedestrian node (to 0 where there is none)
  // with its speed gone; a random or parked one is removed.
  for(const car of [...this.cars]){
   if(car.disposed)continue;
   const body=car.car.body,t=body.translation();if(t.y>MAP_Z_LOW_LIMIT)continue;
   if(car.missionCar&&!car.wrecked||car.occupied){
    const node=this.sim.nearestPedNode?.({x:t.x,y:t.y,z:t.z}),to=node?{x:node.x,y:node.y+3,z:node.z}:{x:t.x,y:0,z:t.z};
    body.setTranslation(to,true);body.setLinvel({x:0,y:0,z:0},true);body.setAngvel({x:0,y:0,z:0},true);
   }else if(!car.missionCar){this.cars.delete(car);this.generated.delete(car);this.driven.delete(car);car.dispose();}
  }
  // A script's vehicles stay, however far off, until the script deletes them or lets them go (INTRO1 parks a homie's
  // BMX out of the way and uses it again; it used to be culled from under the script).
  for(const plane of [...this.planes])if(!plane.occupied&&!plane.policeHeli&&!plane.missionCar&&distanceToFocus(plane)>350)this.removePlane(plane);
  for(const boat of this.boats)if(!boat.occupied&&!boat.missionCar&&distanceToFocus(boat)>350){boat.dispose();this.boats.delete(boat);this.generated.delete(boat);}
  for(const bike of this.bikes)if(!bike.occupied&&!bike.missionCar&&distanceToFocus(bike)>350&&!this.keepConvoyVehicle?.(bike)){bike.dispose();this.bikes.delete(bike);this.generated.delete(bike);}
  if(!cutscene)this.processGenerators(now);
 }
 private processGenerators(now:number){
  if(this.networked&&!this.networkHost)return;
  if(!this.catalog)return;
  // CCarGenerator::Process: generators under 950 work while the player is outside, those at 950 or higher (the
  // interiors) while he is inside.
  const outside=this.outside();
  const p=this.sim.worldFocus,catalog=this.catalog;
  // FindPlayerSpeed: the occupied car's velocity, or the on-foot displacement (only its direction matters).
  const occ=this.occupied,vel=occ&&!occ.disposed?occ.car.body.linvel():{x:p.x-this.sim.player.previous.x,z:p.z-this.sim.player.previous.z};
  const live=new Set(this.generated.values()),speed={x:vel.x,y:-vel.z};
  // CCarCtrl::NumParkedCars counts every vehicle a generator made, bikes, boats and aircraft too, and the spawns
  // still loading stand for the cars they will be.
  const parkedLimit=parkedCarLimit(Math.floor(this.sim.timeMinutes/60)%24);let parked=this.generated.size+this.pendingGenerators.size;
  const candidates=this.records.filter(record=>{
   if(this.pendingGenerators.has(record.id)||live.has(record.id))return false;
   if((record.position[2]<950)!==outside)return false;
   // A script generator runs only while its count is not 0 (off until SWITCH_CAR_GENERATOR turns it on).
   if(record.generateCount&&record.generateCount()===0)return false;
   const state=this.generatorState.get(record.id)??{nextGen:0,waitFar:false};
   // The start window lets a generator spawn whatever its timer says.
   if(state.nextGen>now&&this.closeCounter===0)return false;
   const flags=generatorFlags(record.flags);
   // A boat generator the camera sees is in range out to 240 units (CheckIfWithinRangeOfAnyPlayers' bVisible).
   const boatVisible=!!PLAYABLE_BOATS[record.modelId]&&!!this.sphereVisible?.(record.position[0],record.position[2],-record.position[1]);
   const range=generatorInRange({x:p.x-record.position[0],y:-p.z-record.position[1]},p.y-record.position[2],speed,state.waitFar,flags.forceSpawn,this.closeCounter,1,boatVisible);
   if(range.waitFar!==state.waitFar)this.generatorState.set(record.id,{...state,waitFar:range.waitFar});
   return range.eligible;
  }).sort((a,b)=>Math.hypot(a.position[0]-p.x,-a.position[1]-p.z)-Math.hypot(b.position[0]-p.x,-b.position[1]-p.z));
  const groundAt=(record:WorldCarGenerator)=>{
   const [x,y,z]=record.position,top=z>-100?z+1:1000;
   return this.sim.world.castRay(new RAPIER.Ray({x,y:top,z:-y},{x:0,y:-1,z:0}),top+1000,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
  };
  // CTheCarGenerators::Process runs every generator in range this pass: each spawns unless the parked cap holds it
  // (DoInternalProcessing's 5 by day, 10 by night, which an ignore-population-limit record passes).
  for(const candidate of candidates){
   if(!generatorFlags(candidate.flags).ignorePopulationLimit&&parked>=parkedLimit)continue;
   const chosen=candidate.modelId===-1?this.randomParkedRecord([candidate],groundAt):candidate;
   if(!chosen)continue;
   const model=chosen.modelId;
   if(PLAYABLE_PLANES[model]){
    if(!groundAt(chosen))continue;
   }else if(!PLAYABLE_BIKES[model]&&!PLAYABLE_BOATS[model]&&candidate.modelId!==-1){
    if(!isBuildableCar(catalog,catalog.definitions.find(v=>v.id===model))||!groundAt(chosen))continue;
   }
   parked++;
   void this.generateVehicle(chosen,groundAt,now);
  }
 }
 // INTRO2 switches a generator off and clears the driveway before creating
 // its mission car. A pending model must respect both operations.
 private canPublishGenerator(record:WorldCarGenerator,now:number){
  if(this.disposed)return false;
  if(!this.pendingGenerators.get(record.id)?.cleared&&record.generateCount?.()!==0)return true;
  this.generatorState.set(record.id,{nextGen:now+GENERATOR_TAKEN_WAIT_MS,waitFar:true});
  return false;
 }
 private async generateVehicle(chosen:WorldCarGenerator,groundAt:(record:WorldCarGenerator)=>RAPIER.RayColliderHit|null,now:number){
  const catalog=this.catalog!,model=chosen.modelId;
  const [x,nativeY,nativeZ]=chosen.position,z=-nativeY;
  this.pendingGenerators.set(chosen.id,{record:chosen,cleared:false});
  try{
   if(PLAYABLE_PLANES[model]){
    const assets=await catalog.load(model);
    if(!this.canPublishGenerator(chosen,now)||!inGeneratorRange(this.sim.worldFocus,x,nativeZ,z))return;
    const plane=this.installPlane(catalog,assets,x,z,chosen.angle,chosen.plateText?.());
    this.generated.set(plane,chosen.id);
   }else if(PLAYABLE_BIKES[model]||PLAYABLE_BOATS[model]){
    await this.generateBikeOrBoat(chosen,groundAt,now);
   }else{
    const assets=await loadFixedWorldCar(catalog,chosen);
    if(!this.canPublishGenerator(chosen,now))return;
    // Query around the native elevation so bridges and garages keep their own floor.
    const top=nativeZ>-100?nativeZ+1:1000;
    // A fresh random pick longer than 8 units (its bounding box's y extent) is dropped, to be picked again.
    const random=this.randomModels.get(chosen.id);
    if(random&&!random.colours){const b=assets.collision.bounds;if(b.max[1]-b.min[1]>8){this.randomModels.delete(chosen.id);return;}}
    const hit=groundAt(chosen);if(!hit)return;
    const y=top-hit.timeOfImpact-assets.collision.bounds.min[2];
    if(!inGeneratorRange(this.sim.worldFocus,x,y,z))return;
    // Something stands where the car would go: try again 4 ms on, once the player has been far away.
    if(this.blocked(chosen.position,assets.collision.bounds)){const state=this.generatorState.get(chosen.id)??{nextGen:0,waitFar:false};this.generatorState.set(chosen.id,{nextGen:state.nextGen+4,waitFar:true});return;}
    const angle=Math.trunc(chosen.angle*256/(Math.PI*2))*Math.PI*2/256;
    this.installCustomPlate(assets,undefined,chosen.plateText?.());
    const car=new WorldCar(this.sim,this.scene,assets,{x,y,z},this.road,angle);car.fadeIn();car.otherCar=handle=>this.carByBody(handle);car.otherVehicle=handle=>this.vehicleByBody(handle);
    car.driverless=true;car.playerVehicle=()=>this.occupied;car.playerBikeBody=()=>this.occupiedBike?.body.handle;
    car.waterLevel=this.waterLevel;car.locked=rollDoorLock(chosen.doorLockChance);car.alarmArmed=rollAlarm(chosen.alarmChance);
    const colours=assets.colourIndices;
    if(random&&!random.colours&&colours)random.colours=[colours[0],colours[1]];
    this.trackCar(car);this.generated.set(car,chosen.id);
    this.generatorState.set(chosen.id,{nextGen:now+4,waitFar:this.generatorState.get(chosen.id)?.waitFar??false});
    if(model===588&&car.modelId===588)this.onHotdogVan?.(car);
   }
  }catch(error){
   if(this.disposed)return;
   this.failures.set(chosen.id,error instanceof Error?error.message:String(error));
   if(PLAYABLE_PLANES[model])this.generatorState.set(chosen.id,{nextGen:now+GENERATOR_TAKEN_WAIT_MS,waitFar:false});
  }finally{
   this.pendingGenerators.delete(chosen.id);
  }
 }
 /** CTrain::InitTrains' four track files, shared by ambient and script-created trains. */
 trainTracks(){
  return this.tracks??=openStaticWorld(this.base).then(source=>Promise.all(TRAIN_TRACK_FILES.map(async file=>{
   const path=`data/paths/${file}`,resource=source.manifest.resources.find(r=>r.path===path);
   requireAsset(resource,`Missing native track resource: ${path}`);
   return readTrainTrack(await (await source.resource(resource)).text());
  }))).then(tracks=>{
   this.failures.delete('train-tracks');
   return this.loadedTracks=tracks;
  },error=>{
   this.tracks=undefined;
   if(!this.disposed)this.failures.set('train-tracks',String(error));
   throw error;
  });
 }
 private async loadTrainAssets(layout:readonly number[]){
  const catalog=await this.catalogReady;
  const models=new Map(await Promise.all([...new Set(layout)].map(async id=>[id,await catalog.load(id)] as const)));
  return {catalog,models};
 }
 private installTrain(carriages:NativeTrainCarriage[],tracks:readonly TrainTrack[],{catalog,models}:Awaited<ReturnType<WorldFleet['loadTrainAssets']>>){
  return carriages.map(c=>{
   const asset=models.get(c.model.model)!,t=new WorldTrain(this.sim.world,this.scene,asset,c,tracks[c.trackId],rotatedColours(catalog,asset.vehicle.model));
   this.trains.add(t);this.trainOf.set(c,t);return t;
  })[0];
 }
 private beginTrainLightingStep():TrainLighting{
  this.trainGround.beginTrainLightingStep(this.railLightingSources?.());
  return {night:nativeDayNightBalance(this.sim.timeMinutes),lightAt:this.trainGround.lightAtTrainNode};
 }
 /** CreateMissionTrain: the type's carriages on the track nearest the native point, the engine returned. */
 async spawnMissionTrain(type:number,point:{x:number;y:number;z:number},clockwise:boolean,nowMs:number){
  const layout=TRAIN_TYPES[type];if(!layout)return undefined;
  const [tracks,assets]=await Promise.all([this.trainTracks(),this.loadTrainAssets(layout)]);
  if(this.disposed)return undefined;
  const carriages=createMissionTrain(tracks,point,clockwise,type,id=>trainCarriageModel(assets.models.get(id)!));
  const lighting=this.beginTrainLightingStep();
  for(const c of carriages)c.processControl(tracks,1,nowMs,0,undefined,lighting);
  return this.installTrain(carriages,tracks,assets);
 }
 /** CTrain::DoTrainGenerationAndRemoval: cull before the disable gate; creation waits for the selected models. */
 stepAmbientTrains(previousMs:number,nowMs:number,player:readonly [number,number,number],camera:readonly [number,number,number],
  region:number,disabled:boolean,cityUnlocked:number,tunnelFlags:(point:readonly [number,number,number])=>number){
  if(!this.trainPopulation.due(previousMs,nowMs,player))return;
  let found=false;
  for(const t of this.trains){
   if(t.carriage.missionTrain||!t.carriage.isFront)continue;
   found=true;
   let retain=false;
   for(let c:NativeTrainCarriage|undefined=t.carriage;c;c=c.next){
    if(this.trainOf.get(c)?.occupied||Math.hypot(c.position[0]-camera[0],c.position[1]-camera[1])<220){retain=true;break;}
   }
   if(!retain)this.removeMissionTrain(t);
  }
  if(disabled)return;
  const tracks=this.loadedTracks;
  if(!tracks){
   if(!this.tracks&&nowMs>=this.nextAmbientTrackLoadMs){
    this.nextAmbientTrackLoadMs=nowMs+5000;
    void this.trainTracks().catch(()=>{});
   }
   return;
  }
  const pending=this.pendingTrain;
  if(!pending){
   const plan=!found&&this.trainPopulation.choose(tracks,camera,player,region,tunnelFlags);
   if(plan)this.pendingTrain={plan};
   return;
  }
  const {plan,assets}=pending;
  if(!assets){
   if(!pending.loading){
    pending.loading=true;
    void this.loadTrainAssets(TRAIN_TYPES[plan.type]).then(loaded=>{pending.assets=loaded;})
     .catch(error=>{if(!this.disposed)this.failures.set('ambient-train',String(error));this.pendingTrain=undefined;});
   }
   return;
  }
  this.pendingTrain=undefined;
  if(!this.trainPopulation.canMaterialize(plan,tracks,camera))return;
  const carriages=createAmbientTrain(tracks,plan.track,plan.node,plan.clockwise,plan.type,id=>trainCarriageModel(assets.models.get(id)!));
  const stations=this.stationDist??=stationDistances(tracks);
  const lighting=this.beginTrainLightingStep();
  for(const c of carriages)c.processControl(tracks,1,nowMs,cityUnlocked,stations,lighting);
  const engine=carriages[0],cruise=this.trainPopulation.cruise(plan,tracks);
  setTrainSpeed(engine,Math.min(cruise,trainStationControl(engine,tracks[plan.track].totalLength,stations).speed));
  setTrainCruiseSpeed(engine,cruise);
  this.installTrain(carriages,tracks,assets);
 }
 /** CTrain::IsNextStationAllowed's station for a carriage's train, from its engine; undefined before the tracks load. */
 trainNextStation(carriage:NativeTrainCarriage){
  let engine=carriage;while(engine.prev)engine=engine.prev;
  const tracks=this.loadedTracks;if(!tracks)return undefined;
  this.stationDist??=stationDistances(tracks);
  return nextStation(engine.railDistance,engine.clockwise,this.stationDist);
 }
 private stationDist?:number[];
 /** Undefined while tracks load, null if no station is allowed, otherwise the native engine update. */
 skipTrainToAllowedStation(carriage:NativeTrainCarriage,allowed:(station:number)=>boolean){
  const tracks=this.loadedTracks;if(!tracks)return undefined;
  this.stationDist??=stationDistances(tracks);
  return skipTrainToAllowedStation(carriage,this.stationDist,allowed)??null;
 }
 /** The browser's carriage for a CTrain. */
 trainFor(carriage:NativeTrainCarriage|undefined){return carriage&&this.trainOf.get(carriage);}
 /** CTrain::ProcessControl for every carriage, each train from its engine back, then the bodies to their places. */
 stepTrains(timeStep:number,nowMs:number,cityUnlocked:number){
  this.trainCollisionWindows.length=0;
  const tracks=this.loadedTracks;if(!tracks||!this.trains.size)return;
  const lighting=this.beginTrainLightingStep();
  for(const t of this.trains){
   if(!t.carriage.isFront&&t.carriage.prev)continue;
   for(let c:NativeTrainCarriage|undefined=t.carriage;c;c=c.next){
    const train=this.trainOf.get(c);if(!train)continue;
    if(!train.frozen)c.processControl(tracks,timeStep,nowMs,cityUnlocked,this.stationDist,lighting);
    train.applyPose();
    if(!c.isFront&&!c.isLast)continue;
    // MarkSurroundingEntitiesForCollisionWithTrain scans around the predicted nose of each end carriage.
    const nose=train.nativeBody.boundsMax.y;
    const x=c.position[0]+nose*c.forward[0]+timeStep*c.moveSpeed[0],y=c.position[1]+nose*c.forward[1]+timeStep*c.moveSpeed[1],r=TRAIN_SCAN_RADIUS;
    const minX=Math.max(0,trainSector(x-r)),maxX=Math.min(WORLD_LAST_SECTOR,trainSector(x+r));
    const minY=Math.max(0,trainSector(y-r)),maxY=Math.min(WORLD_LAST_SECTOR,trainSector(y+r));
    if(minX<=maxX&&minY<=maxY)this.trainCollisionWindows.push({minX,maxX,minY,maxY});
   }
  }
 }
 /** SetNewTrainPosition updates the entity immediately; ProcessControl follows the rail on the next step. */
 setTrainPosition(train:WorldTrain,point:{x:number;y:number;z:number}){
  const tracks=this.loadedTracks,c=train.carriage;if(!tracks)return;
  c.setPositionOnTrack(tracks[c.trackId],point);
  train.applyPose(true);
 }
 /** A carriage leaves the world (CWorld::Remove and delete); its neighbours let go of it. */
 removeTrainCarriage(train:WorldTrain){
  const c=train.carriage;
  if(c.prev)c.prev.next=undefined;
  if(c.next){c.next.prev=undefined;}
  this.trains.delete(train);this.trainOf.delete(c);train.dispose();
 }
 /** RemoveOneMissionTrain: this carriage and every one behind it. */
 removeMissionTrain(train:WorldTrain){
  for(let c:NativeTrainCarriage|undefined=train.carriage;c;){const next:NativeTrainCarriage|undefined=c.next;const t=this.trainOf.get(c);if(t)this.removeTrainCarriage(t);c=next;}
 }
 /** RemoveMissionTrains: every mission train's carriages (the player's own vehicle aside, which is no train here). */
 removeMissionTrains(){for(const t of [...this.trains])if(t.carriage.missionTrain)this.removeTrainCarriage(t);}
 /** ReleaseOneMissionTrain and ReleaseMissionTrains: the carriages stop being the mission's. */
 releaseMissionTrain(train:WorldTrain){for(let c:NativeTrainCarriage|undefined=train.carriage;c;c=c.next)c.missionTrain=false;}
 releaseMissionTrains(){for(const t of this.trains)t.carriage.missionTrain=false;}
 /** RemoveAllTrains: every train the world holds. The browser has no train boarding yet. */
 removeAllTrains(){for(const t of [...this.trains])this.removeTrainCarriage(t);}
 dispose(){this.setRemoteVehicle(undefined);this.disposed=true;for(const train of this.trains)train.dispose();this.trains.clear();for(const plane of this.planes)plane.dispose();this.planes.clear();for(const boat of this.boats)boat.dispose();this.boats.clear();for(const bike of this.bikes)bike.dispose();this.bikes.clear();for(const car of this.cars)car.dispose();this.cars.clear();this.generated.clear();this.catalog=undefined;}
}
