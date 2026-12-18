// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCx_zJOzVWRIiUsGtlTV0rsdCIpQ-f4Ek0",
  authDomain: "uno-with-my-gf-kasi-bore-b34d9.firebaseapp.com",
  databaseURL: "https://uno-with-my-gf-kasi-bore-b34d9-default-rtdb.firebaseio.com",
  projectId: "uno-with-my-gf-kasi-bore-b34d9",
  storageBucket: "uno-with-my-gf-kasi-bore-b34d9.firebasestorage.app",
  messagingSenderId: "187054992516",
  appId: "1:187054992516:web:800c976b057c1256f7a6d1",
  measurementId: "G-T705TBKYV3"
};

const $ = id => document.getElementById(id);
const screens = ["home","waiting","game","result"];
const COLORS = ["red","yellow","green","blue"];
const colorHex = {red:"#ed435b",yellow:"#e9b92f",green:"#29ad78",blue:"#3479db"};
let db, auth, uid, roomId, roomRef, roomListener, playerId, currentRoom, pendingWildIndex=null;

function showScreen(id){screens.forEach(s=>$(s).classList.toggle("hidden",s!==id));}
function say(id,text){$(id).textContent=text||"";}
function code(){return Math.random().toString(36).slice(2,7).toUpperCase();}
function newId(){return Math.random().toString(36).slice(2,10);}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function makeDeck(){
  const d=[];
  COLORS.forEach(color=>{
    d.push({id:newId(),color,value:"0"});
    for(let n=1;n<=9;n++)for(let k=0;k<2;k++)d.push({id:newId(),color,value:String(n)});
    ["skip","reverse","draw2"].forEach(value=>{for(let k=0;k<2;k++)d.push({id:newId(),color,value});});
  });
  for(let i=0;i<4;i++){d.push({id:newId(),color:"wild",value:"wild"},{id:newId(),color:"wild",value:"wild4"});}
  return shuffle(d);
}
function takeCard(r){
  if(!r.deck.length){
    if(r.discard.length<=1) return null;
    const top=r.discard.pop();
    r.deck=shuffle(r.discard.splice(0));
    r.discard=[top];
  }
  return r.deck.pop()||null;
}
function deal(hand,r,n){for(let i=0;i<n;i++){const c=takeCard(r);if(c)hand.push(c);}}
function firstDiscard(r){
  let c=takeCard(r);
  while(c && (c.color==="wild" || ["skip","reverse","draw2"].includes(c.value))){
    r.deck.unshift(c);c=takeCard(r);
  }
  return c;
}
function initialState(name){
  const r={players:[{id:uid,name,hand:[]},{id:null,name:"",hand:[]}],deck:makeDeck(),discard:[],turn:0,currentColor:"red",status:"waiting",message:"Waiting for your second player.",winner:null,unoPending:null,drawnCardId:null,drawnFor:null,lastActionAt:Date.now()};
  deal(r.players[0].hand,r,7);
  const first=firstDiscard(r);if(first){r.discard.push(first);r.currentColor=first.color;}
  return r;
}
function setupFirebase(){
  if(firebaseConfig.apiKey==="YOUR_API_KEY"){say("homeMessage","Firebase is not configured yet. Follow the setup guide in README.md.");return false;}
  if(!firebase.apps.length)firebase.initializeApp(firebaseConfig);
  auth=firebase.auth();db=firebase.database();return true;
}
async function ensureAuth(){
  if(!setupFirebase())throw new Error("Add your Firebase settings in app.js first.");
  if(!auth.currentUser)await auth.signInAnonymously();
  uid=auth.currentUser.uid;
}
function cleanName(){return $("playerName").value.trim().slice(0,18);}

function toList(value){
  if(Array.isArray(value))return value;
  if(!value || typeof value!=="object")return [];
  return Object.keys(value)
    .filter(key=>/^\d+$/.test(key))
    .sort((a,b)=>Number(a)-Number(b))
    .map(key=>value[key]);
}

async function createRoom(){
  if(!cleanName()){say("homeMessage","Enter your name first.");return;}
  try{
    await ensureAuth();
    let created=false;
    for(let i=0;i<5&&!created;i++){
      roomId=code();roomRef=db.ref("rooms/"+roomId);
      const result=await roomRef.transaction(old=>old===null?initialState(cleanName()):undefined);
      created=result.committed;
    }
    if(!created)throw new Error("Couldn't create a room. Please try again.");
    playerId=0;listenRoom();$("roomCodeDisplay").textContent=roomId;showScreen("waiting");
  }catch(e){say("homeMessage",e.message);}
}

async function joinRoom(){
  const name=cleanName();
  const entered=$("roomCodeInput").value.trim().toUpperCase().replace(/[^A-Z0-9]/g,"");

  if(!name){say("homeMessage","Enter your name first.");return;}
  if(entered.length!==5){say("homeMessage","Enter the exact 5-character room code.");return;}

  try{
    await ensureAuth();
    roomId=entered;
    roomRef=db.ref("rooms/"+roomId);

    const roomSnapshot=await roomRef.once("value");

    if(!roomSnapshot.exists()){
      say("homeMessage","Room not found. Check the host's displayed code.");
      return;
    }

    const roomData=roomSnapshot.val();
    const players=toList(roomData.players);
    const deck=toList(roomData.deck);

    if(roomData.status!=="waiting"){
      say("homeMessage","This room has already started.");
      return;
    }

    if(!players.length || !deck.length){
      say("homeMessage","Room data is incomplete. Create a new room.");
      return;
    }

    if(players[1] && players[1].id){
      say("homeMessage","This room is already full.");
      return;
    }

    const result=await roomRef.transaction(room=>{
      if(!room || room.status!=="waiting")return;

      room.players=toList(room.players);
      room.deck=toList(room.deck);
      room.discard=toList(room.discard);

      if(!room.players[1])room.players[1]={id:null,name:"",hand:[]};
      if(room.players[1].id)return;

      room.players[1]={id:uid,name,hand:[]};
      deal(room.players[1].hand,room,7);
      room.status="playing";
      room.message=name+" joined. Your turn starts now!";
      room.lastActionAt=Date.now();

      return room;
    });
    
if(!result.committed){
  const latest = result.snapshot.val();

  console.log("JOIN TRANSACTION FAILED");
  console.log("Room data:", latest);
  console.log("Room status:", latest?.status);
  console.log("Players:", latest?.players);
  console.log("Player 2:", latest?.players?.[1]);

  say("homeMessage",
    "Join was not committed. Check the browser console for details.");
  return;
}

    playerId=1;
    listenRoom();

  }catch(e){
    console.error("Join room failed:",e);
    say("homeMessage","Firebase error: "+(e.message||"Unknown error"));
  }
}

function listenRoom(){
  if(roomListener&&roomRef)roomRef.off("value",roomListener);
  roomListener=snap=>{
    if(!snap.exists()){showScreen("home");say("homeMessage","This room is no longer available.");return;}
    currentRoom=snap.val();render();
  };
  roomRef.on("value",roomListener);
}
function label(c){return ({skip:"⊘",reverse:"↻",draw2:"+2",wild:"W",wild4:"+4"})[c.value]||c.value;}
function cardClass(c){return c.color==="wild"?"wild-card":c.color;}
function makeCard(c,extra){
  const el=document.createElement("button");el.className="uno-card "+cardClass(c)+" "+(extra||"");
  if(c.color==="wild")el.style.background="conic-gradient(#ed435b 0 25%,#e9b92f 0 50%,#29ad78 0 75%,#3479db 0)";
  el.innerHTML="<span>"+label(c)+"</span>";return el;
}
function topCard(r){return r.discard[r.discard.length-1];}
function legal(card,r,idx){
  if(!card||r.status!=="playing"||r.turn!==playerId)return false;
  if(r.drawnFor===playerId && r.drawnCardId && card.id!==r.drawnCardId)return false;
  if(card.color==="wild"){
    if(card.value==="wild4" && r.players[playerId].hand.some(c=>c.id!==card.id&&c.color===r.currentColor))return false;
    return true;
  }
  return card.color===r.currentColor||card.value===topCard(r).value;
}
function render(){
  const r=currentRoom,me=r.players[playerId],opp=r.players[1-playerId];
  $("gameRoomCode").textContent=roomId;$("myName").textContent=me.name;$("opponentName").textContent=opp.name||"Waiting for player";
  $("myCount").textContent=me.hand.length+" cards";$("opponentCount").textContent=(opp.hand?.length||0)+" cards";
  $("opponentHand").innerHTML="";
  (opp.hand||[]).forEach(()=>{const b=document.createElement("div");b.className="back-card";$("opponentHand").appendChild(b);});
  const old=$("discardCard"),newTop=makeCard(topCard(r),"discard-card");newTop.id="discardCard";old.replaceWith(newTop);
  $("currentColor").textContent="COLOR: "+r.currentColor.toUpperCase();$("currentColor").style.color=colorHex[r.currentColor];
  const myTurn=r.status==="playing"&&r.turn===playerId;
  $("myTurn").classList.toggle("hidden",!myTurn);$("opponentTurn").classList.toggle("hidden",myTurn||r.status!=="playing");
  $("statusBanner").textContent=r.message|| (myTurn?"Your turn. Match a color, number, or symbol.":"Waiting for your opponent.");
  $("myHand").innerHTML="";
  me.hand.forEach((c,i)=>{
    const b=makeCard(c,"hand-card");b.disabled=!legal(c,r,i);b.addEventListener("click",()=>play(i));$("myHand").appendChild(b);
  });
  $("drawBtn").disabled=!myTurn||!!r.drawnCardId;
  $("drawBtn").textContent=r.drawnFor===playerId?"Card drawn":"Draw card";
  $("passBtn").classList.toggle("hidden",!(myTurn&&r.drawnFor===playerId));
  $("unoBtn").textContent=r.unoPending===playerId?"UNO! CALLED":r.unoPending===1-playerId?"CATCH UNO!":"UNO!";
  $("unoBtn").disabled=!(r.unoPending!==null || me.hand.length===2&&myTurn);
  if(r.status==="waiting"){showScreen(playerId===0?"waiting":"game");if(playerId===0)$("roomCodeDisplay").textContent=roomId;}
  else if(r.status==="finished"){showScreen("result");$("winnerTitle").textContent=r.winner===uid?"You won!":opp.name+" won!";$("winnerSubtitle").textContent="Nice game. Ready for a rematch?";}
  else showScreen("game");
}
async function mutate(fn){
  if(!roomRef)return;
  const res=await roomRef.transaction(r=>{
    if(!r||r.status!=="playing")return;
    fn(r);
    r.lastActionAt=Date.now();
    return r;
  });
  if(!res.committed)say("gameMessage","That move couldn't be completed. Please try again.");
}
function clearUnoIfOpponentActs(r){
  if(r.unoPending!==null&&r.unoPending!==playerId)r.unoPending=null;
}
async function play(index,chosenColor){
  const r=currentRoom,c=r?.players[playerId]?.hand[index];
  if(!c||!legal(c,r,index))return;
  if(c.color==="wild"&&!chosenColor){pendingWildIndex=index;$("colorModal").classList.remove("hidden");return;}
  await mutate(state=>{
    if(state.turn!==playerId)return;
    const hand=state.players[playerId].hand,card=hand[index];
    if(!legal(card,state,index))return;
    clearUnoIfOpponentActs(state);
    hand.splice(index,1);state.discard.push(card);state.currentColor=chosenColor||card.color;
    state.drawnCardId=null;state.drawnFor=null;
    const next=1-playerId;
    if(hand.length===0){state.status="finished";state.winner=uid;state.unoPending=null;state.message=state.players[playerId].name+" wins!";return;}
    if(hand.length===1)state.unoPending=playerId;
    let nextTurn=next,detail=" played "+label(card)+".";
    if(["skip","reverse"].includes(card.value)){nextTurn=playerId;detail+=" They play again.";}
    if(card.value==="draw2"||card.value==="wild4"){
      const count=card.value==="draw2"?2:4;
      deal(state.players[next].hand,state,count);nextTurn=playerId;
      detail+=" Opponent draws "+count+" cards; play again.";
    }
    state.turn=nextTurn;state.message=state.players[playerId].name+detail;
  });
  pendingWildIndex=null;$("colorModal").classList.add("hidden");
}
async function draw(){
  if(!currentRoom||currentRoom.turn!==playerId||currentRoom.drawnCardId)return;
  await mutate(r=>{
    if(r.turn!==playerId||r.drawnCardId)return;
    clearUnoIfOpponentActs(r);
    const c=takeCard(r);if(!c){r.turn=1-playerId;r.message="No cards left to draw. Turn passed.";return;}
    r.players[playerId].hand.push(c);r.drawnCardId=c.id;r.drawnFor=playerId;
    r.message="You drew a card. Play it if it's legal, or pass your turn.";
  });
}
async function passTurn(){
  await mutate(r=>{
    if(r.turn!==playerId||r.drawnFor!==playerId)return;
    clearUnoIfOpponentActs(r);r.drawnCardId=null;r.drawnFor=null;r.turn=1-playerId;r.message=r.players[playerId].name+" passed. Opponent's turn.";
  });
}
async function unoAction(){
  const r=currentRoom;if(!r)return;
  if(r.unoPending===playerId){await roomRef.update({unoPending:null,message:r.players[playerId].name+" called UNO! 🎉"});return;}
  if(r.unoPending===1-playerId){
    await mutate(state=>{
      if(state.unoPending!==1-playerId)return;
      deal(state.players[1-playerId].hand,state,2);
      state.unoPending=null;state.message=state.players[playerId].name+" caught "+state.players[1-playerId].name+"! Two-card penalty.";
    });return;
  }
  say("gameMessage","You can call UNO when you have one card left.");
}
async function rematch(){
  const r=currentRoom;if(!r)return;
  await roomRef.transaction(old=>{
    if(!old||old.status!=="finished")return;
    const fresh={players:old.players.map(p=>({id:p.id,name:p.name,hand:[]})),deck:makeDeck(),discard:[],turn:0,currentColor:"red",status:"playing",message:"New round! Good luck.",winner:null,unoPending:null,drawnCardId:null,drawnFor:null,lastActionAt:Date.now()};
    fresh.players.forEach(p=>deal(p.hand,fresh,7));
    const first=firstDiscard(fresh);if(first){fresh.discard.push(first);fresh.currentColor=first.color;}
    return fresh;
  });
}
async function leave(){
  if(roomListener&&roomRef)roomRef.off("value",roomListener);
  if(roomRef&&currentRoom&&currentRoom.status==="waiting"&&playerId===0)await roomRef.remove();
  roomId=null;roomRef=null;currentRoom=null;playerId=null;showScreen("home");
}
async function copyCode(target){
  try{await navigator.clipboard.writeText(roomId);say(target,"Room code copied!");}
  catch(e){say(target,"Room code: "+roomId);}
}
$("createBtn").addEventListener("click",createRoom);$("joinBtn").addEventListener("click",joinRoom);
$("copyCodeBtn").addEventListener("click",()=>copyCode("waitingMessage"));
$("copyGameCodeBtn").addEventListener("click",()=>copyCode("gameMessage"));
$("drawBtn").addEventListener("click",draw);$("drawPile").addEventListener("click",draw);
$("passBtn").addEventListener("click",passTurn);$("unoBtn").addEventListener("click",unoAction);
$("leaveWaitingBtn").addEventListener("click",leave);$("leaveGameBtn").addEventListener("click",leave);
$("rematchBtn").addEventListener("click",rematch);$("backHomeBtn").addEventListener("click",leave);
document.querySelectorAll(".color-choice").forEach(b=>b.addEventListener("click",()=>{if(pendingWildIndex!==null)play(pendingWildIndex,b.dataset.color);}));
$("roomCodeInput").addEventListener("input",e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,""));
