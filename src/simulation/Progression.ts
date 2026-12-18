import {captureGymCheckpoint,readGymCheckpoint,restoreGymCheckpoint,type GymCheckpoint} from './gymCheckpoint';
import {readSavedCalendar,type SavedCalendar} from '../engine/ScmClock';
import {STAT_DAYS_PASSED_IN_GAME,STAT_NUMBER_OF_HOSPITAL_VISITS,STAT_TIMES_BUSTED} from './nativeGameLogic';
import {readShoppingCheckpoint,type ShoppingCheckpoint} from './shoppingCheckpoint';
import {WEAPONS} from '../weapons/catalog';
import {skillStatWeapon,type WeaponInventory} from '../weapons/Inventory';
import type {Simulation} from './Simulation';
import {STAT_CITY_UNLOCKED,STAT_CRIMINALS_KILLED_ON_VIGILANTE_MISSION,STAT_FLYING_SKILL,STAT_HIGHEST_VIGILANTE_MISSION_LEVEL,STAT_KILLS_SINCE_LAST_CHECKPOINT,STAT_PEOPLE_YOUVE_WASTED,STAT_TOTAL_LEGITIMATE_KILLS,type ScmStats} from '../engine/ScmGameState';
import {parseFlightSchoolProgress,readFlightSchoolProgress,writeFlightSchoolProgress,type FlightSchoolProgress} from '../assets/flightSchoolProgress';
import type {FlightSchoolLayout} from '../assets/scmFlightSchool';
import {CHEAT_ALL_TAXIS_NITRO,CHEAT_PROSTITUTES_PAY_YOU} from '../engine/ScmCheats';
import type {ScmRuntime} from '../engine/ScmRuntime';
import type {ScmPickups} from '../engine/ScmPickups';
import {bindFlightSchoolStory,parseFlightSchoolStory,type FlightSchoolStoryProgress} from './flightSchoolStory';
import {NativeZonesVisited} from '../world/nativeZonesVisited';
import {STAT_LONGEST_WHEELIE_DISTANCE,STAT_LONGEST_STOPPIE_DISTANCE,STAT_LONGEST_2_WHEELS_DISTANCE,
 STAT_LONGEST_WHEELIE_TIME,STAT_LONGEST_STOPPIE_TIME,STAT_LONGEST_2_WHEELS_TIME} from './nativeWheelStats';
import {STAT_AUTO_REPAIR_AND_PAINTING_BUDGET,STAT_VEHICLE_RESPRAYS,HIDEOUT_SLOT_COUNT,STORED_CARS_PER_GARAGE,readStoredCar,type StoredCar} from '../engine/ScmGarages';
import {applyScriptMeleeMove} from './nativeMelee';
import {assetRevenueKey,PICKUP_SLOTS} from '../assets/pickupTypes';
import {nativePickupCoordinate} from '../assets/nativePickupPosition';
import {readSavedMapVisibility,type SavedMapVisibility} from './nativeMapVisibility';
import {readSavedBuildingSwaps,type SavedBuildingSwaps} from './nativeBuildingSwap';
import {readSavedWeather,type SavedWeather} from '../world/nativeWeather';
import {readSavedExtraColour,type SavedExtraColour} from '../world/LocalTimecycle';
import {checkpointMissionTitle,readIntroCheckpoint,type IntroCheckpoint} from './introCheckpoint';
const KEY='web-gta.progress.v1';
export const PROGRESSION_STORAGE_KEY=KEY;
export const PROGRESSION_SHARED_KEY='web-gta.progress.shared.v1';
export const CHECKPOINT_SLOT_COUNT=8;
export const SHARED_CHECKPOINT_SLOT=9;
export interface CheckpointSlot {number:number;record:string|null;occupied:boolean;mission?:string;shared?:boolean}
export function readCheckpointSlot(value:string|null){
 return value&&/^(?:[1-8]|9)$/.test(value)?Number(value):undefined;
}
const checkpointKey=(slot:number)=>slot===SHARED_CHECKPOINT_SLOT?PROGRESSION_SHARED_KEY:slot===1?KEY:`${KEY}.slot${slot}`;
// The completion latch COPCAR reads before awarding the level 12 upgrade in the bundled MAIN.SCM.
const VIGILANTE_COMPLETED=1488*4;
const validMoney=(n:number)=>Number.isInteger(n)&&n>=-9999999&&n<=999999999;

// These are permanent mission rewards. The rest of the cheat table is session-only.
function missionRewards({playerInfo,cheats}:ScmRuntime['game']){
 return {doesNotGetTired:playerInfo.doesNotGetTired,fireProof:playerInfo.fireProof,fastReload:playerInfo.fastReload,
  taxiBoost:cheats.isActive(CHEAT_ALL_TAXIS_NITRO),pimp:cheats.isActive(CHEAT_PROSTITUTES_PAY_YOU)};
}
type MissionRewards=ReturnType<typeof missionRewards>;
function readMissionRewards(value:unknown):MissionRewards|undefined{
 if(!value||typeof value!=='object')return;
 const {doesNotGetTired,fireProof,fastReload,taxiBoost,pimp}=value as Partial<MissionRewards>;
 return {doesNotGetTired:doesNotGetTired===true,fireProof:fireProof===true,fastReload:fastReload===true,
  taxiBoost:taxiBoost===true,pimp:pimp===true};
}
const VEHICLE_STATS=[STAT_LONGEST_WHEELIE_DISTANCE,STAT_LONGEST_STOPPIE_DISTANCE,STAT_LONGEST_2_WHEELS_DISTANCE,
 STAT_LONGEST_WHEELIE_TIME,STAT_LONGEST_STOPPIE_TIME,STAT_LONGEST_2_WHEELS_TIME,
 STAT_AUTO_REPAIR_AND_PAINTING_BUDGET,STAT_VEHICLE_RESPRAYS] as const;
const STAT_SAFEHOUSE_VISITS=136;
const VISIT_STATS=[['arrests',STAT_TIMES_BUSTED],['days',STAT_DAYS_PASSED_IN_GAME],
 ['hospital',STAT_NUMBER_OF_HOSPITAL_VISITS],['safehouse',STAT_SAFEHOUSE_VISITS]] as const;
const KILL_STATS=[['people',STAT_PEOPLE_YOUVE_WASTED],['pending',STAT_KILLS_SINCE_LAST_CHECKPOINT],['career',STAT_TOTAL_LEGITIMATE_KILLS]] as const;
/** The largest save the loader reads, well above what its own caps allow (2000 pickups, 512 stunt jumps, 200 tags). A
 * save that would not fit is not written, so the last one the loader accepts stays. */
const MAX_SAVE_LENGTH=512*1024;
const finite=(v:unknown,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max;
const int32=(v:unknown):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=-0x80000000&&v<=0x7fffffff;
function readSave(raw:string|null|undefined){
 if(!raw||raw.length>MAX_SAVE_LENGTH)return undefined;
 try{const data=JSON.parse(raw);return data?.version===1?data:undefined;}catch{return undefined;}
}
const saveRevision=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>0?value:0;
const nextRevision=(value:number)=>value<Number.MAX_SAFE_INTEGER?value+1:1;
function loadPropertyRows(rows:unknown,target:Map<string,number>,maxValue:number){
 if(!Array.isArray(rows))return;
 for(const row of rows.slice(0,64)){
  if(Array.isArray(row)&&typeof row[0]==='string'&&/^-?\d{1,5},-?\d{1,5}$/.test(row[0])&&Number.isInteger(row[1])&&finite(row[1],maxValue))target.set(row[0],row[1]);
 }
}
function loadAssetRevenue(rows:unknown,balances:Map<string,number>,elapsed:Map<string,number>){
 if(!Array.isArray(rows))return;
 for(const row of rows.slice(0,PICKUP_SLOTS)){
  if(!Array.isArray(row)||typeof row[0]!=='string'||!/^-?\d{1,5},-?\d{1,5},-?\d{1,5}$/.test(row[0])||
     typeof row[1]!=='number'||!finite(row[1],0xffffffff))continue;
  const [x,y,z]=row[0].split(',').map(Number);
  if(assetRevenueKey([x/8,y/8,z/8])!==row[0])continue;
  if(row[1]>0)balances.set(row[0],row[1]);
  if(Number.isInteger(row[2])&&row[2]>0&&finite(row[2],0xffffffff))elapsed.set(row[0],row[2]);
 }
}
type ScriptAssetRevenue=[x:number,y:number,z:number,limit:number,rate:number];
function readScriptAssetRevenue(rows:unknown):ScriptAssetRevenue[]|undefined{
 if(!Array.isArray(rows)||rows.length>PICKUP_SLOTS)return undefined;
 const assets:ScriptAssetRevenue[]=[];
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==5)return undefined;
  const [x,y,z,limit,rate]=row;
  if(![x,y,z].every(p=>typeof p==='number'&&nativePickupCoordinate(p)===p)||
     !Number.isInteger(limit)||!finite(limit,0xffffffff)||!Number.isInteger(rate)||!finite(rate,0xffff))return undefined;
  assets.push([x,y,z,limit,rate]);
 }
 return assets;
}
interface SavedLocation {x:number;y:number;z:number;heading:number;timeMinutes:number;weekDay?:number;calendar?:SavedCalendar;armour?:number;area?:number;enexStack?:number[];enexLinks?:[number,number][];weather?:SavedWeather;extraColour?:SavedExtraColour;intro?:IntroCheckpoint;shopping?:ShoppingCheckpoint;storyUnavailable?:true}
const validEnexIndex=(i:unknown):i is number=>typeof i==='number'&&Number.isInteger(i)&&i>=0&&i<400;
const validCheckpointLocation=(saved:SavedLocation|undefined|null):saved is SavedLocation=>!!saved&&
 [saved.x,saved.y,saved.z,saved.heading,saved.timeMinutes].every(v=>typeof v==='number'&&Number.isFinite(v))&&
 Math.abs(saved.x)<4000&&Math.abs(saved.y)<4000&&saved.z>-200&&saved.z<2000&&saved.timeMinutes>=0&&saved.timeMinutes<1440;
/** The player's progress the game keeps between sessions, in a bounded, versioned local save: money, weapons and
 * their practice, vehicle/body/training stats, city unlocks, collected pickups, sprayed tags, stunt jumps, explored map squares, the cars in
 * the safehouse garages and the last save point. Saves from before the Activities were removed keep loading; their fields are ignored. */
export class Progression {
/** Raw integer stat 160: native counter awards update the saved value read by weak/std/pro ride sets. */
 drivingSkill=0;
 /** Raw integer cycling skill 230, shared with the script and native cycling awards. */
 cyclingSkill=0;
 /** Raw motorbike skill 229 also supplies CPed::GetBikeRidingSkill. */
 bikeSkill=0;
 private flyingSkill=0;
 private flightSchool?:FlightSchoolProgress;
 private flightSchoolBinding?:{base:number;view:DataView};
 private flightSchoolStory?:FlightSchoolStoryProgress|null;
 private readFlightSchoolStory?:()=>FlightSchoolStoryProgress|undefined;
 private cityUnlocked?:number;
 private maxArmour?:number;
 private vigilanteCompleted=false;
 private vigilanteKills=0;
 private highestVigilanteLevel=0;
 private rewards?:MissionRewards;
 private gym?:GymCheckpoint;
 private scriptBinding?:{game:ScmRuntime['game'];globals:DataView};
 private readonly vehicleStats:Record<number,number>={};
 private visits={arrests:0,days:0,hospital:0,safehouse:0};
 private killStats={people:0,pending:0,career:0};
 private killsByPedType=new Int32Array(32);
 /** CStats::Save/Load (PC 0x5D3B40/0x5D3BF0) store fat/stamina/muscle/raw max health (21–24) as floats and lungs (225) as int.
  * This browser-save subset keeps their current values; native training counters are not serialized. */
 readonly trainingStats={stamina:100,lungCapacity:0,fat:0,muscle:0,maxHealth:569};
 /** Body fields belong to a loaded save, or to MAIN after its initial defaults have run. */
 private bodyStatsOwned=new Set<'fat'|'muscle'|'maxHealth'>();
 /** CTagManager::Save: sprayed tags' alphas by tag key. */
 tags:[string,number][]=[];
 /** Collected one-time pickups and collectables (CPickups states), by ScmPickup id. */
 readonly pickups=new Set<string>();
 /** Property positions and what the player paid, independent of session-specific pickup handles. */
 readonly ownedProperties=new Map<string,number>();
 /** Uncollected revenue at each pickup's native position. Cash and revenue are saved together on payout. */
 readonly assetRevenue=new Map<string,number>();
 /** Time played since each asset's last scheduled update, relative to the current session. */
 readonly assetRevenueElapsed=new Map<string,number>();
 readAssetRevenueElapsed?:()=>ReadonlyMap<string,number>;
 private scriptAssetRevenue?:ScriptAssetRevenue[];
 private scriptRevenueSource?:ScmPickups;
 private restoredScriptAssetRevenue=false;
 /** Story offers earned so far, with the progress value used by their follow-up script when present. */
 readonly propertyOffers=new Map<string,number>();
 /** CTheZones' explored map squares, saved as the original saves them. */
 readonly zones=new NativeZonesVisited();
 /** CStuntJumpManager found/completed jumps, by ScmStuntJump id. */
 stuntJumpsFound=new Set<string>();stuntJumpsDone=new Set<string>();
 /** CGarages::aCarsInSafeHouse, which CGarages::Save writes: the cars each safehouse garage keeps behind its door. */
 storedCars:(StoredCar|null)[][]=Array.from({length:HIDEOUT_SLOT_COUNT},()=>Array<StoredCar|null>(STORED_CARS_PER_GARAGE).fill(null));
 /** Where the last save point put the player (native x/y, browser height), the clock it saved and, inside, the
  * interior (CGame::currArea) and the doors taken into it (CEntryExitManager's stack, as pool indices). */
 savedLocation?:SavedLocation;private saveTime=0;
 /** The permanent map flags from the last completed checkpoint save. */
 savedMapVisibility?:SavedMapVisibility;
 savedBuildingSwaps?:SavedBuildingSwaps;
 /** Whether stored progress was loaded (cash, weapons, stats or a save point), which New Game would throw away. */
 hadSave=false;
 /** The save's revision this tab last read or wrote; a write bumps it. */
 private revision=0;
 /** The record this session opened or last wrote. Undefined means it could not read the store at launch. */
 private lastStored?:string|null;
 private lastSavedState?:string;
 /** The saved game changed elsewhere, so this tab stopped overwriting it. */
 conflict=false;
 private preserveCheckpoint=false;
 get replacesCheckpoint(){return !!this.savedLocation||this.preserveCheckpoint;}
 get canAutosave(){return !this.manualSavesOnly;}
 /** A fresh game skips loading the old record. Campaign slots change only on a confirmed save. */
 constructor(private inventory:WeaponInventory,private sim:Simulation,private storage?:Pick<Storage,'getItem'|'setItem'>,fresh=false,private manualSavesOnly=false,private activeSlot=1,private canWriteSharedSlot:()=>boolean=()=>true){
  try{
   this.lastStored=storage?.getItem(checkpointKey(activeSlot));
   const data=readSave(this.lastStored);this.revision=saveRevision(data?.revision);
   this.preserveCheckpoint=fresh&&manualSavesOnly&&data?.reset!==true&&validCheckpointLocation(data?.savedLocation);
   if(!data||fresh||data.reset===true)return;
   this.hadSave=true;
   // CPlayerInfo::m_nMoney is signed: the HUD draws a debt as -$%07d.
   if(validMoney(data.money))sim.money=data.money;
   // Stat 160 is int32. Older browser distance awards stored fractions in the natural 0–1000 range.
   const driving=data.drivingSkill;
   if(typeof driving==='number'&&Number.isFinite(driving)&&driving>=-2147483648&&driving<=2147483647&&(Number.isInteger(driving)||driving>=0&&driving<=1000))this.drivingSkill=Math.trunc(driving);
   const bike=data.bikeSkill;
   if(Number.isInteger(bike)&&bike>=-2147483648&&bike<=2147483647)this.bikeSkill=bike;
   const cycling=data.cyclingSkill;
   if(Number.isInteger(cycling)&&cycling>=-2147483648&&cycling<=2147483647)this.cyclingSkill=cycling;
   const flying=data.flyingSkill;
   if(Number.isInteger(flying)&&flying>=-2147483648&&flying<=2147483647)this.flyingSkill=flying;
   this.flightSchool=parseFlightSchoolProgress(data.flightSchool);
   if(Object.hasOwn(data,'flightSchoolStory'))this.flightSchoolStory=parseFlightSchoolStory(data.flightSchoolStory)??null;
   if(Number.isInteger(data.cityUnlocked)&&data.cityUnlocked>=-2147483648&&data.cityUnlocked<=2147483647)this.cityUnlocked=data.cityUnlocked;
   if(Number.isInteger(data.maxArmour)&&finite(data.maxArmour,255))this.maxArmour=data.maxArmour;
   this.rewards=readMissionRewards(data.rewards);
   this.gym=readGymCheckpoint(data.gym);
   this.vigilanteCompleted=data.vigilanteCompleted===true;
   if(Number.isInteger(data.vigilanteKills)&&finite(data.vigilanteKills,0x7fffffff))this.vigilanteKills=data.vigilanteKills;
   if(Number.isInteger(data.highestVigilanteLevel)&&finite(data.highestVigilanteLevel,0x7fffffff))this.highestVigilanteLevel=data.highestVigilanteLevel;
   for(const [key] of VISIT_STATS){
    const value=data.visits?.[key];
    if(int32(value)&&value>=0)this.visits[key]=value;
   }
   if(data.vehicleStats&&typeof data.vehicleStats==='object'&&!Array.isArray(data.vehicleStats)){
    for(const id of VEHICLE_STATS){
     const value=data.vehicleStats[id];
     if(typeof value!=='number'||value<0||!Number.isFinite(Math.fround(value)))continue;
     if(id===STAT_VEHICLE_RESPRAYS&&!int32(value))continue;
     this.vehicleStats[id]=id===STAT_VEHICLE_RESPRAYS?value:Math.fround(value);
    }
   }
   const kills=data.killStats;
   for(const [key] of KILL_STATS)if(int32(kills?.[key]))this.killStats[key]=kills[key];
   const byType=kills?.byType;
   if(Array.isArray(byType)&&byType.length===this.killsByPedType.length&&byType.every(int32))this.killsByPedType.set(byType);
   const training=data.trainingStats,lung=training?.lungCapacity;
   for(const field of ['stamina','fat','muscle','maxHealth'] as const){const value=training?.[field];if(typeof value==='number'&&Number.isFinite(value)&&Number.isFinite(Math.fround(value))){this.trainingStats[field]=Math.fround(value);if(field!=='stamina')this.bodyStatsOwned.add(field);}}
   if(Number.isInteger(lung)&&lung>=-2147483648&&lung<=2147483647)this.trainingStats.lungCapacity=lung;
   // The clip is checked against the magazines once WEAPON.DAT has loaded (the inventory holds the rows until then).
   if(Array.isArray(data.ammo))inventory.restoreAmmo(data.ammo.filter((row:unknown):row is [number,number,number]=>Array.isArray(row)&&row.length===3&&WEAPONS.some(w=>w.id===row[0])&&finite(row[1],1000)&&finite(row[2],100000)&&Number.isInteger(row[1])&&Number.isInteger(row[2])));
   // The weapons held; older saves without slot ownership retain the new game's unarmed default.
   if(Array.isArray(data.owned)){inventory.owned.clear();inventory.owned.add(0);for(const id of data.owned)if(WEAPONS.some(w=>w.id===id))inventory.owned.add(id);}
   if(Array.isArray(data.practice))for(const row of data.practice)if(Array.isArray(row)&&WEAPONS.some(w=>w.id===row[0])&&finite(row[1],1000))inventory.practice.set(skillStatWeapon(row[0]),row[1]);
   if(Number.isInteger(data.fightingStyle)&&data.fightingStyle>=4&&data.fightingStyle<=16)inventory.fightingStyle=data.fightingStyle;
   const moves=data.allowedAttackMoves;
   if(Number.isInteger(moves)&&moves>=0&&moves<=15){
    // Old browser saves stored the latest script command in this field. Their new-game mask was already 15.
    inventory.allowedAttackMoves=data.meleeMoveMask===true||moves>6?moves:applyScriptMeleeMove(0,moves);
   }
   if(Array.isArray(data.pickups))for(const id of data.pickups.slice(0,2000))if(typeof id==='string'&&id.length<=64)this.pickups.add(id);
   loadPropertyRows(data.ownedProperties,this.ownedProperties,999999999);
   loadPropertyRows(data.propertyOffers,this.propertyOffers,32);
   loadAssetRevenue(data.assetRevenue,this.assetRevenue,this.assetRevenueElapsed);
   this.scriptAssetRevenue=readScriptAssetRevenue(data.scriptAssetRevenue);
   this.zones.load(data.zonesVisited);
   if(Array.isArray(data.tags))this.tags=data.tags.slice(0,200).filter((t:unknown)=>Array.isArray(t)&&typeof t[0]==='string'&&t[0].length<=64&&finite(t[1],255)&&Number.isInteger(t[1]));
   const saved=data.savedLocation;
   if(validCheckpointLocation(saved)){
    const intro=readIntroCheckpoint(saved.intro);
    this.savedLocation={x:saved.x,y:saved.y,z:saved.z,heading:saved.heading,timeMinutes:saved.timeMinutes,weekDay:typeof saved.weekDay==='number'&&Number.isInteger(saved.weekDay)&&saved.weekDay>=1&&saved.weekDay<=7?saved.weekDay:undefined,
    calendar:readSavedCalendar(saved.calendar),armour:finite(saved.armour,255)?saved.armour:undefined,weather:readSavedWeather(saved.weather),extraColour:readSavedExtraColour(saved.extraColour),intro,shopping:readShoppingCheckpoint(saved.shopping),
    storyUnavailable:!intro&&(saved.storyUnavailable===true||saved.intro!=null)?true:undefined,
    ...(typeof saved.area==='number'&&Number.isInteger(saved.area)&&saved.area>0&&saved.area<=18?{area:saved.area,
     enexStack:Array.isArray(saved.enexStack)?saved.enexStack.slice(0,8).filter(validEnexIndex):[],
     enexLinks:Array.isArray(saved.enexLinks)?saved.enexLinks.slice(0,8).filter((pair:unknown)=>Array.isArray(pair)&&pair.length===2&&pair.every(validEnexIndex)):undefined}:{})};
   }
   // The opening starts unarmed. Only a valid checkpoint restores the active slot.
   if(this.savedLocation&&Number.isInteger(data.selected))inventory.select(data.selected);
   this.savedMapVisibility=readSavedMapVisibility(data.mapVisibility);
   this.savedBuildingSwaps=readSavedBuildingSwaps(data.buildingSwaps);
   for(const [key,set] of [['stuntJumpsFound',this.stuntJumpsFound],['stuntJumpsDone',this.stuntJumpsDone]] as const)if(Array.isArray(data[key]))for(const id of data[key].slice(0,256))if(typeof id==='string'&&id.length<=64&&/^jump:\d+$/.test(id))set.add(id);
   if(Array.isArray(data.storedCars))this.storedCars.forEach((slot,i)=>{const row=data.storedCars[i];if(Array.isArray(row))for(let k=0;k<STORED_CARS_PER_GARAGE;k++)slot[k]=readStoredCar(row[k])??null;});
  }catch{/* Disabled storage or invalid saves leave the playable defaults intact. */}
 }
 /** Share one value with SET/INCREMENT_STAT, natural training, breath/sprint capacity and body movement.
  * Binding itself neither awards a gain nor refills the player. */
 bindTrainingStats(stats:ScmStats,options:{deferBody?:boolean}={}){
  stats.bind(22,{get:()=>this.trainingStats.stamina,set:value=>{this.trainingStats.stamina=value;}});
  stats.bind(225,{get:()=>this.trainingStats.lungCapacity,set:value=>{this.trainingStats.lungCapacity=value;}});
  if(!options.deferBody)this.bindBodyStats(stats);
 }
 /** MAIN writes stat 160 = 0 at file offset 56079. Replay that setup before restoring saved driving ownership. */
 bindDrivingStats(stats:ScmStats){
  stats.bind(160,{get:()=>this.drivingSkill,set:value=>{this.drivingSkill=value;}});
 }
 /** Restore saved cycling skill after MAIN setup, before ordinary riding starts. */
 bindCyclingStats(stats:ScmStats){
  stats.bind(230,{get:()=>this.cyclingSkill,set:value=>{this.cyclingSkill=value;}});
 }
 /** Keep saved motorbike skill authoritative after MAIN setup. */
 bindBikeStats(stats:ScmStats){
  stats.bind(229,{get:()=>this.bikeSkill,set:value=>{this.bikeSkill=value;}});
 }
 /** Restore permanent rewards, workout history and COPCAR records after MAIN initializes. */
 bindScriptProgress({game,scriptSpace:space}:ScmRuntime){
  const globals=new DataView(space.buffer,space.byteOffset,space.byteLength);
  this.scriptBinding={game,globals};
  if(this.gym)restoreGymCheckpoint(globals,this.gym);
  if(this.rewards){
   const {doesNotGetTired,fireProof,fastReload,taxiBoost,pimp}=this.rewards;
   Object.assign(game.playerInfo,{doesNotGetTired,fireProof,fastReload});
   game.cheats.set(CHEAT_ALL_TAXIS_NITRO,taxiBoost);
   game.cheats.set(CHEAT_PROSTITUTES_PAY_YOU,pimp);
  }
  if(this.maxArmour!==undefined)game.playerInfo.maxArmour=this.maxArmour;
  if(this.vigilanteCompleted)globals.setInt32(VIGILANTE_COMPLETED,1,true);
  game.stats.bind(STAT_CRIMINALS_KILLED_ON_VIGILANTE_MISSION,{get:()=>this.vigilanteKills,set:value=>{this.vigilanteKills=value;}});
  game.stats.bind(STAT_HIGHEST_VIGILANTE_MISSION_LEVEL,{get:()=>this.highestVigilanteLevel,set:value=>{this.highestVigilanteLevel=value;}});
 }
 /** CStats::Save persists recovery history alongside kill totals and counts by pedestrian type. */
 bindHistoryStats(stats:ScmStats){
  // GET_WHEELIE_STATS consumes the last run. Only the permanent records
  // in CStats survive a save, so loading cannot announce the stunt again.
  for(const id of VEHICLE_STATS){
   if(this.vehicleStats[id]===undefined&&stats.get(id)>0)this.vehicleStats[id]=stats.get(id);
   stats.bind(id,{get:()=>this.vehicleStats[id]??0,set:value=>{this.vehicleStats[id]=value;}});
  }
  // The ID sets already prevent repeat payouts, including on older saves.
  stats.set(144,this.stuntJumpsFound.size);
  stats.set(145,this.stuntJumpsDone.size);
  for(const [key,id] of VISIT_STATS)stats.bind(id,{get:()=>this.visits[key],set:value=>{this.visits[key]=value;}});
  for(const [key,id] of KILL_STATS)stats.bind(id,{get:()=>this.killStats[key],set:value=>{this.killStats[key]=value;}});
  stats.pedsKilledOfThisType.set(this.killsByPedType);
  this.killsByPedType=stats.pedsKilledOfThisType;
 }
 /** Restore just the asset pickups present in the saved game, rebinding globals to the new pool handles. */
 bindScriptAssetRevenue(runtime:ScmRuntime){
  const pickups=this.scriptRevenueSource=runtime.game.pickups,saved=this.scriptAssetRevenue;
  if(!saved)return false;
  const sites=runtime.assetRevenueGlobals();
  if(!sites?.size)return false;
  const pending=new Map<string,ScriptAssetRevenue>();
  for(const row of saved){
   const [x,y,z]=row,key=assetRevenueKey([x,y,z]);
   if(sites.get(key)==null)return false;
   pending.set(key,row);
  }
  const space=runtime.scriptSpace,globals=new DataView(space.buffer,space.byteOffset,space.byteLength);
  for(const pickup of pickups.protectionPickups()){
   const {x,y,z}=pickup.position,key=assetRevenueKey([x,y,z]),offset=sites.get(key);
   if(offset==null)continue;
   const restored=pending.get(key);
   if(restored){
    pickups.restoreProtectionTerms(pickup,restored[3],restored[4]);
    globals.setInt32(offset,pickup.handle,true);
    pending.delete(key);
   }else{
    if(globals.getInt32(offset,true)===pickup.handle)globals.setInt32(offset,-1,true);
    pickups.remove(pickup.handle);
   }
  }
  for(const [key,[x,y,z,limit,rate]] of pending){
   const handle=pickups.createProtectionPickup({x,y,z},limit,rate);
   globals.setInt32(sites.get(key)!,handle,true);
  }
  return this.restoredScriptAssetRevenue=true;
 }
 private savedScriptAssetRevenue(){
  if(!this.scriptRevenueSource)return this.scriptAssetRevenue;
  const assets=new Map<string,ScriptAssetRevenue>();
  for(const pickup of this.scriptRevenueSource.protectionPickups()){
   const {x,y,z}=pickup.position;
   assets.set(assetRevenueKey([x,y,z]),[x,y,z,pickup.price??0,pickup.moneyPerDay??0]);
  }
  return [...assets.values()];
 }
 private savedAssetRevenue(){
  const elapsed=this.readAssetRevenueElapsed?.()??this.assetRevenueElapsed;
  if(!this.assetRevenue.size&&!elapsed.size)return undefined;
  const rows:[site:string,balance:number,elapsed?:number][]=[];
  for(const [key,balance] of this.assetRevenue){
   const time=elapsed.get(key);
   rows.push(time?[key,balance,time]:[key,balance]);
  }
  for(const [key,time] of elapsed)if(!this.assetRevenue.has(key))rows.push([key,0,time]);
  return rows;
 }
 /** INITIAL sets the lesson defaults before the saved grades and selectors are restored. DESERT5 owns subsequent writes. */
 bindFlightSchool(runtime:ScmRuntime,layout?:FlightSchoolLayout){
  runtime.game.stats.bind(STAT_FLYING_SKILL,{get:()=>this.flyingSkill,set:value=>{this.flyingSkill=value;}});
  if(!layout)return;
  const {scriptSpace:space}=runtime,{scoreBase:base,graduation}=layout;
  const view=new DataView(space.buffer,space.byteOffset,space.byteLength);
  this.flightSchoolBinding={base,view};
  if(this.flightSchool)writeFlightSchoolProgress(view,base,this.flightSchool);
  if(graduation){
   // Saves from the first browser implementation kept the grades but dropped the story unlock.
   const legacyGraduate=this.flightSchoolStory===undefined&&this.flightSchool?.bestScores.every(score=>score>=70);
   const saved=this.flightSchoolStory??(legacyGraduate?{stage:graduation.firstStage,hasStoryMarker:true}:undefined);
   this.readFlightSchoolStory=bindFlightSchoolStory(runtime,view,graduation,saved,!this.restoredScriptAssetRevenue);
  }
 }
 private savedFlightSchool(){
  const binding=this.flightSchoolBinding;
  const school=binding?readFlightSchoolProgress(binding.view,binding.base):this.flightSchool;
  if(school&&(school.introduced||school.unlocked>1||school.licenceNoticeShown||school.bestScores.some(score=>score>0)))return school;
 }
 /** Restore city unlocks after MAIN's defaults when continuing from an actual save point. */
 bindCityUnlocked(stats:ScmStats){
  if(!this.savedLocation||this.cityUnlocked===undefined)this.cityUnlocked=stats.get(STAT_CITY_UNLOCKED);
  stats.bind(STAT_CITY_UNLOCKED,{get:()=>this.cityUnlocked!,set:value=>{this.cityUnlocked=value;}});
 }
 /** MAIN gives a fresh CJ fat 200 and muscle 50 after CStats::Init zeroes them (raw health stat starts at 569).
  * Apply saved fields after that setup, or adopt its current values when those fields were absent. */
 bindBodyStats(stats:ScmStats){
  for(const [field,id] of [['fat',21],['muscle',23],['maxHealth',24]] as const){
   if(!this.bodyStatsOwned.has(field)){this.trainingStats[field]=stats.get(id);this.bodyStatsOwned.add(field);}
   stats.bind(id,{get:()=>this.trainingStats[field],set:value=>{this.trainingStats[field]=value;}});
  }
 }
 private savedTrainingStats(){const {stamina,lungCapacity,fat,muscle,maxHealth}=this.trainingStats;return {stamina,lungCapacity,...(this.bodyStatsOwned.has('fat')?{fat}:{}),...(this.bodyStatsOwned.has('muscle')?{muscle}:{}),...(this.bodyStatsOwned.has('maxHealth')?{maxHealth}:{})};}
 /** AR_STATS.DAT's STAT_INC_*_SKILL increment per weapon type, once loaded. */
 skillIncrements?:ReadonlyMap<number,number>;
 /** A hit that trains the weapon: CWeapon::DoBulletImpact calls UpdateStatsWhenWeaponHit only for the types with skill
  * stats (22-32). That routine is a retail stub; the port adds AR_STATS.DAT's increment for the weapon each hit (5
  * before the file has loaded). */
 hit(id:number){
  if(id<22||id>32)return;
  const stat=skillStatWeapon(id);this.inventory.practice.set(stat,Math.min(1000,(this.inventory.practice.get(stat)??0)+(this.skillIncrements?.get(id)??5)));
 }
 /** Periodic save. Driving skill belongs to the native action/reaction counter, not distance traveled.
  * Legacy ride arguments remain accepted while old callers migrate to the counter. */
 tick(dt:number,_driving?:boolean,_arrested?:boolean){
  if(!this.canAutosave)return;
  this.saveTime+=dt;if(this.saveTime>=5){this.saveTime=0;this.autosave();}
 }
 snapshot(){return {practice:this.inventory.practice.get(skillStatWeapon(this.inventory.selected))??0,skill:this.inventory.snapshot().skill,drivingSkill:this.drivingSkill,tags:this.tags};}
 /** Told once when the periodic save starts failing (storage full, blocked, or the save too long), and again only
  * after one has succeeded since. */
 onSaveFailed?:(reason:'storage'|'conflict')=>void;
 onSaved?:(record:string,slot:number)=>void;
 private saveFailing=false;
 private autosave(){
  if(!this.storage)return;
  const ok=this.save();if(!ok&&!this.saveFailing)this.onSaveFailed?.(this.conflict?'conflict':'storage');this.saveFailing=!ok;
 }
 checkpointSlots(includeEmptyShared=false):CheckpointSlot[]|undefined{
  if(!this.storage)return;
  const storage=this.storage;
  try{
   const slots:CheckpointSlot[]=Array.from({length:CHECKPOINT_SLOT_COUNT},(_,i)=>{
    const number=i+1,record=storage.getItem(checkpointKey(number)),data=readSave(record);
    const occupied=data?.reset!==true&&validCheckpointLocation(data?.savedLocation);
    const intro=occupied?readIntroCheckpoint(data.savedLocation.intro):undefined;
    const mission=intro&&checkpointMissionTitle(intro);
    return {number,record,occupied,mission};
   });
   const sharedRecord=storage.getItem(PROGRESSION_SHARED_KEY);
   if(sharedRecord||includeEmptyShared){
    const data=readSave(sharedRecord),occupied=data?.reset!==true&&validCheckpointLocation(data?.savedLocation);
    const intro=occupied?readIntroCheckpoint(data.savedLocation.intro):undefined;
    slots.push({number:SHARED_CHECKPOINT_SLOT,record:sharedRecord,occupied,mission:intro&&checkpointMissionTitle(intro),shared:true});
   }
   return slots;
  }catch{return undefined;}
 }
 /** Return the group's last checkpoint, or this player's saved checkpoint when starting a new room. */
 getShareableSave():string|undefined{
  const storage=this.storage;if(!storage)return undefined;
  try{
   if(this.activeSlot!==SHARED_CHECKPOINT_SLOT&&(this.hadSave||this.savedLocation)){
    const record=storage.getItem(checkpointKey(this.activeSlot)),data=readSave(record);
    if(data&&validCheckpointLocation(data.savedLocation)&&typeof record==='string')return record;
   }
   const shared=storage.getItem(PROGRESSION_SHARED_KEY),sharedData=readSave(shared);
   if(sharedData&&validCheckpointLocation(sharedData.savedLocation)&&typeof shared==='string')return shared;
   return undefined;
  }catch{return undefined;}
 }
 /** Copy a room checkpoint to its reserved slot without replacing personal saves. */
 receiveSharedSave(record:string){
  const storage=this.storage,data=readSave(record);
  if(!storage||!data||!validCheckpointLocation(data.savedLocation))return false;
  try{storage.setItem(PROGRESSION_SHARED_KEY,record);return true;}catch{return false;}
 }
 /** Mirror a host checkpoint to the shared slot and return the record sent to everyone. */
 shareSavedCheckpoint(record:string,sourceSlot=this.activeSlot){
  const storage=this.storage,data=readSave(record);
  if(!storage||!data||!validCheckpointLocation(data.savedLocation))return undefined;
  if(sourceSlot===SHARED_CHECKPOINT_SLOT)return record;
  try{
   const current=readSave(storage.getItem(PROGRESSION_SHARED_KEY));
   const shared=JSON.stringify({...data,revision:nextRevision(saveRevision(current?.revision))});
   if(shared.length>MAX_SAVE_LENGTH)return undefined;
   storage.setItem(PROGRESSION_SHARED_KEY,shared);
   return shared;
  }catch{return undefined;}
 }
 get activeSaveSlot(){return this.activeSlot;}
 /** Save local progress only while the record still matches the one this session observed. */
 save(checkpoint?:{location:SavedLocation;daysPassed?:number;storedCars?:Progression['storedCars'];mapVisibility?:SavedMapVisibility;buildingSwaps?:SavedBuildingSwaps},slot?:CheckpointSlot){
  if(!this.canAutosave&&!checkpoint)return false;
  if(!validMoney(this.sim.money)||!this.storage||(slot&&!checkpoint)||(this.conflict&&!slot))return false;
  try{
   const mapVisibility=checkpoint?.mapVisibility??this.savedMapVisibility;
   const buildingSwaps=checkpoint?checkpoint.buildingSwaps:this.savedBuildingSwaps;
   const script=this.scriptBinding;
   // Only a confirmed checkpoint commits pending kills. Save the projected totals before changing them in play.
   // Prepare the post-save counters without recording a visit on a refused or failed write.
   const visits=checkpoint?{...this.visits,safehouse:this.visits.safehouse+1,days:this.visits.days+(checkpoint.daysPassed??0)}:this.visits;
   const kills=checkpoint?{...this.killStats,pending:0,career:(this.killStats.career+Math.max(0,this.killStats.pending))|0}:this.killStats;
   const byType=this.killsByPedType.some(count=>count!==0)?[...this.killsByPedType]:undefined;
   const state=JSON.stringify({
    version:1,money:this.sim.money,selected:this.inventory.selected,fightingStyle:this.inventory.fightingStyle,allowedAttackMoves:this.inventory.allowedAttackMoves,meleeMoveMask:true,
    ammo:this.inventory.ammoRows(),owned:[...this.inventory.owned],practice:[...this.inventory.practice],pickups:[...this.pickups],
    ownedProperties:this.ownedProperties.size?[...this.ownedProperties]:undefined,
    propertyOffers:this.propertyOffers.size?[...this.propertyOffers]:undefined,
    assetRevenue:this.savedAssetRevenue(),
    scriptAssetRevenue:this.savedScriptAssetRevenue(),
    stuntJumpsFound:[...this.stuntJumpsFound],stuntJumpsDone:[...this.stuntJumpsDone],savedLocation:checkpoint?.location??this.savedLocation,
    drivingSkill:this.drivingSkill,cyclingSkill:this.cyclingSkill,bikeSkill:this.bikeSkill,cityUnlocked:this.cityUnlocked,trainingStats:this.savedTrainingStats(),
    rewards:script?missionRewards(script.game):this.rewards,
    gym:script?captureGymCheckpoint(script.globals):this.gym,
    maxArmour:script?.game.playerInfo.maxArmour??this.maxArmour,
    vigilanteCompleted:(script?script.globals.getInt32(VIGILANTE_COMPLETED,true)===1:this.vigilanteCompleted)||undefined,
    vigilanteKills:this.vigilanteKills||undefined,highestVigilanteLevel:this.highestVigilanteLevel||undefined,
    vehicleStats:this.vehicleStats,visits,killStats:kills.people||kills.pending||kills.career||byType?{...kills,byType}:undefined,
    flyingSkill:this.flyingSkill,flightSchool:this.savedFlightSchool(),
    flightSchoolStory:this.readFlightSchoolStory?this.readFlightSchoolStory()??null:this.flightSchoolStory,
    tags:this.tags,zonesVisited:this.zones.save(),storedCars:checkpoint?.storedCars??this.storedCars,mapVisibility,buildingSwaps,
   });
   const number=slot?.number??this.activeSlot,key=checkpointKey(number);
   if(number===SHARED_CHECKPOINT_SLOT&&!this.canWriteSharedSlot())return false;
   const current=this.storage.getItem(key);
   if(this.lastStored===undefined&&current===null)this.lastStored=null;
   if(current!==(slot?slot.record:this.lastStored)){if(number===this.activeSlot)this.conflict=true;return false;}
   if(slot||state!==this.lastSavedState){
    const revision=nextRevision(slot?saveRevision(readSave(current)?.revision):this.revision);
    // Comparing an unchanged state takes one serialization. Only a changed state needs the revision appended.
    const text=`${state.slice(0,-1)},"revision":${revision}}`;
    if(text.length>MAX_SAVE_LENGTH)return false;
    this.storage.setItem(key,text);
    this.activeSlot=number;this.conflict=false;
    this.lastStored=text;this.lastSavedState=state;this.revision=revision;
    try{this.onSaved?.(text,number);}catch{/* The local checkpoint remains valid if online sharing is unavailable. */}
   }
   if(checkpoint){this.preserveCheckpoint=false;this.savedLocation=checkpoint.location;this.savedMapVisibility=mapVisibility;this.savedBuildingSwaps=buildingSwaps;this.killStats=kills;this.visits=visits;}
   return true;
  }catch{return false;}
 }
 /** Delete Game must not remove a checkpoint replaced by another tab since the title loaded. */
 deleteCheckpoint(slot?:CheckpointSlot){
  const storage=this.storage;if(!storage||(slot?!slot.occupied:!this.savedLocation||this.conflict))return false;
  if(slot?.number===SHARED_CHECKPOINT_SLOT&&!this.canWriteSharedSlot())return false;
  try{
   const number=slot?.number??this.activeSlot,key=checkpointKey(number),current=storage.getItem(key);
   if(current!==(slot?slot.record:this.lastStored)){if(number===this.activeSlot)this.conflict=true;return false;}
   const reset=JSON.stringify({version:1,revision:nextRevision(saveRevision(readSave(current)?.revision)),reset:true});
   storage.setItem(key,reset);
   if(storage.getItem(key)!==reset)return false;
   if(number===this.activeSlot){
    if(!slot)this.storage=undefined;
    this.conflict=true;
   }
   return true;
  }catch{return false;}
 }
}
