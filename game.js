// HÀNH TRÌNH BẮT THÚ - JavaScript thuần, có thể mở rộng thêm sau này.
(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const TILE = 40;
  const SAVE_KEY = "hanhTrinhBatThuSave_v1";

  const species = [
    { name:"Mầm Mèo", emoji:"🐱", rarity:"Thường", baseHp:24, catch:0.78, color:"#f3c77b" },
    { name:"Ếch Lá", emoji:"🐸", rarity:"Thường", baseHp:28, catch:0.76, color:"#79c879" },
    { name:"Thỏ Mây", emoji:"🐰", rarity:"Thường", baseHp:22, catch:0.8, color:"#eee5d7" },
    { name:"Cáo Lửa", emoji:"🦊", rarity:"Hiếm", baseHp:34, catch:0.53, color:"#e78c54" },
    { name:"Cú Đêm", emoji:"🦉", rarity:"Hiếm", baseHp:32, catch:0.56, color:"#a88bc7" },
    { name:"Rồng Con", emoji:"🐲", rarity:"Siêu hiếm", baseHp:42, catch:0.34, color:"#73c7bd" }
  ];

  const state = {
    player:{ x: 400, y: 260, speed: 3, level:1, xp:0 },
    balls:8, potions:3, gold:30,
    // Người chơi có sẵn một sinh vật khởi đầu để có thể chiến đấu ngay.
    team:[{name:"Mầm Mèo",emoji:"🐱",level:1,hp:30,maxHp:30}],
    activePet:0, encounter:null,
    keys:{}, grass:[], trees:[], rocks:[], flowers:[], steps:0,
    facing:"down", lastMove:0, toastTimer:null
  };

  const $ = id => document.getElementById(id);
  const rand = (min,max) => Math.random()*(max-min)+min;
  const pick = arr => arr[Math.floor(Math.random()*arr.length)];

  function makeWorld() {
    state.grass=[]; state.trees=[]; state.rocks=[]; state.flowers=[];
    // Các vùng bụi cỏ tập trung thành cụm, tạo lối đi ở giữa bản đồ.
    for(let y=55;y<470;y+=TILE) for(let x=45;x<760;x+=TILE) {
      const nearPath = (y>220 && y<330 && x>100 && x<700) || (x>330 && x<465 && y>80 && y<440);
      if(!nearPath && Math.random()<0.58) state.grass.push({x:x+rand(-5,5),y:y+rand(-5,5)});
    }
    for(let i=0;i<23;i++) {
      let x=rand(35,765),y=rand(45,475);
      if(Math.hypot(x-400,y-260)>120) state.trees.push({x,y});
    }
    for(let i=0;i<12;i++) state.rocks.push({x:rand(30,770),y:rand(35,485)});
    for(let i=0;i<38;i++) state.flowers.push({x:rand(10,790),y:rand(10,510),c:pick(["#fff1a8","#fff","#f6a9b6"])});
  }

  function roundedRect(x,y,w,h,r,color) {
    ctx.fillStyle=color; ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill();
  }

  function drawWorld() {
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle="#91cb7e"; ctx.fillRect(0,0,W,H);

    // Ô cỏ nền
    for(let y=0;y<H;y+=40) for(let x=0;x<W;x+=40) {
      if(((x/40)+(y/40))%2===0) { ctx.fillStyle="#8bc577"; ctx.fillRect(x,y,40,40); }
    }

    // Đường đất uốn lượn
    ctx.fillStyle="#d9c18b";
    ctx.beginPath(); ctx.moveTo(0,330);
    ctx.bezierCurveTo(150,270,230,350,350,315);
    ctx.bezierCurveTo(500,270,620,340,800,275);
    ctx.lineTo(800,350); ctx.bezierCurveTo(620,415,500,340,365,375);
    ctx.bezierCurveTo(210,415,150,330,0,390); ctx.closePath(); ctx.fill();

    // Ao nhỏ
    ctx.fillStyle="#6bbac2"; ctx.beginPath(); ctx.ellipse(690,105,75,39,-.2,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle="#4d9ca7"; ctx.lineWidth=3; ctx.stroke();

    // Bụi cỏ bắt thú
    state.grass.forEach(g=>{
      ctx.fillStyle="#388b50"; ctx.beginPath(); ctx.ellipse(g.x,g.y,15,12,0,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle="#246b42"; ctx.lineWidth=2; ctx.stroke();
      ctx.strokeStyle="#9bdb79"; ctx.lineWidth=2;
      for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(g.x+i*6,g.y+5);ctx.lineTo(g.x+i*7-2,g.y-7);ctx.stroke();}
    });

    // Cây đơn giản
    state.trees.forEach(t=>{
      ctx.fillStyle="#76543c"; ctx.fillRect(t.x-4,t.y+3,8,15);
      ctx.fillStyle="#32794b"; ctx.beginPath(); ctx.arc(t.x,t.y,17,0,Math.PI*2); ctx.fill();
      ctx.fillStyle="#4a9b5d"; ctx.beginPath(); ctx.arc(t.x-7,t.y-5,10,0,Math.PI*2); ctx.fill();
    });
    state.rocks.forEach(r=>{
      ctx.fillStyle="#8b9990"; ctx.beginPath(); ctx.ellipse(r.x,r.y,9,6,-.3,0,Math.PI*2); ctx.fill();
    });
    state.flowers.forEach(f=>{ctx.fillStyle=f.c;ctx.beginPath();ctx.arc(f.x,f.y,2.5,0,Math.PI*2);ctx.fill();});

    // Bảng chỉ dẫn và NPC
    roundedRect(22,22,160,35,7,"#f2e6bd");
    ctx.fillStyle="#3d5742";ctx.font="bold 13px system-ui";ctx.textAlign="left";
    ctx.fillText("ĐỒNG CỎ BÌNH YÊN",32,44);
    drawNPC(610,375);
    drawPlayer();
  }

  function drawNPC(x,y) {
    ctx.fillStyle="#384b75";ctx.beginPath();ctx.arc(x,y+5,12,0,7);ctx.fill();
    ctx.fillStyle="#f1c5a1";ctx.beginPath();ctx.arc(x,y-8,9,0,7);ctx.fill();
    ctx.fillStyle="#d8b65e";ctx.fillRect(x-10,y-18,20,6);
    ctx.fillStyle="#253d30";ctx.font="11px system-ui";ctx.textAlign="center";ctx.fillText("Người hướng dẫn",x,y+27);
  }

  function drawPlayer() {
    const p=state.player;
    // Bóng và thân
    ctx.fillStyle="#55734e55";ctx.beginPath();ctx.ellipse(p.x,p.y+12,13,5,0,0,7);ctx.fill();
    ctx.fillStyle="#324b78";ctx.beginPath();ctx.arc(p.x,p.y+4,12,0,7);ctx.fill();
    ctx.fillStyle="#f0c6a2";ctx.beginPath();ctx.arc(p.x,p.y-8,9,0,7);ctx.fill();
    ctx.fillStyle="#df6257";ctx.fillRect(p.x-10,p.y-19,20,7);
    ctx.fillStyle="#263b42";ctx.fillRect(p.x-5,p.y-9,2,3);ctx.fillRect(p.x+3,p.y-9,2,3);
    ctx.fillStyle="#253d30";ctx.font="11px system-ui";ctx.textAlign="center";ctx.fillText("Bạn",p.x,p.y+29);
  }

  function render() {
    drawWorld();
    requestAnimationFrame(render);
  }

  function updateUI() {
    $("ball-count").textContent=`Bóng: ${state.balls}`;
    $("gold-count").textContent=`Xu: ${state.gold}`;
    $("bag-balls").textContent=state.balls;
    $("bag-potions").textContent=state.potions;
    $("bag-gold").textContent=state.gold;
    $("team-count").textContent=`${state.team.length}/6`;
    $("player-level").textContent=`Cấp ${state.player.level} · ${state.player.xp} XP`;
    $("xp-bar").style.width=`${state.player.xp%100}%`;
    $("team-list").innerHTML="";
    if(!state.team.length) {
      $("team-list").innerHTML='<p class="empty">Đội của bạn đang trống.</p>';
    } else {
      state.team.forEach((pet,i)=>{
        const item=document.createElement("div"); item.className="team-item";
        item.innerHTML=`<span class="pet">${pet.emoji}</span><div><b>${pet.name}</b><small>Cấp ${pet.level} · HP ${pet.hp}/${pet.maxHp}</small></div>`;
        $("team-list").appendChild(item);
      });
    }
  }

  function log(message) { $("log").textContent=message; }
  function toast(message) {
    const el=$("toast"); el.textContent=message; el.hidden=false;
    clearTimeout(state.toastTimer);
    state.toastTimer=setTimeout(()=>el.hidden=true,2200);
  }

  function startEncounter() {
    if(state.encounter) return;
    const s=pick(species);
    const level=Math.max(1,Math.min(12,state.player.level+Math.floor(rand(-1,3))));
    const maxHp=s.baseHp+level*3;
    state.encounter={...s,level,maxHp,hp:maxHp};
    $("battle-overlay").hidden=false;
    $("battle-message").textContent=`Một ${s.name} hoang dã xuất hiện! Bạn có thể làm nó yếu đi hoặc ném bóng ngay.`;
    updateBattleUI();
    log(`Bạn gặp ${s.name} cấp ${level} trong bụi cỏ!`);
  }

  function updateBattleUI() {
    const e=state.encounter; if(!e) return;
    $("wild-emoji").textContent=e.emoji;
    $("wild-name").textContent=e.name;
    $("wild-level").textContent=`Cấp ${e.level} · ${e.rarity}`;
    $("wild-hp-text").textContent=`HP ${e.hp}/${e.maxHp}`;
    $("wild-hp-bar").style.width=`${Math.max(0,e.hp/e.maxHp*100)}%`;
    $("wild-hp-bar").style.background=e.hp/e.maxHp<.3?"#d65c50":"#62b96e";
    const pet=getActivePet();
    $("player-emoji").textContent=pet?pet.emoji:"💤";
    $("player-pet-name").textContent=pet?pet.name:"Không có quái";
    $("player-pet-level").textContent=pet?`Cấp ${pet.level}`:"Hết sinh lực";
    $("player-pet-text").textContent=pet?`HP ${pet.hp}/${pet.maxHp}`:"Không thể chiến đấu";
    $("player-hp-bar").style.width=pet?`${Math.max(0,pet.hp/pet.maxHp*100)}%`:"0%";
    $("player-hp-bar").style.background=pet&&pet.hp/pet.maxHp<.3?"#d65c50":"#62b96e";
  }

  function getActivePet() {
    if(!state.team.length) return null;
    // Ưu tiên quái đang chọn, nếu đã ngất thì tự tìm quái còn HP.
    let pet=state.team[state.activePet];
    if(pet && pet.hp>0) return pet;
    const next=state.team.findIndex(p=>p.hp>0);
    if(next>=0) state.activePet=next;
    return next>=0?state.team[next]:null;
  }

  function closeEncounter() {
    state.encounter=null; $("battle-overlay").hidden=true; updateUI();
  }

  function playerAttack() {
    const e=state.encounter; if(!e) return;
    const pet=getActivePet();
    if(!pet) {
      $("battle-message").textContent="Cả đội đã hết HP! Hãy dùng thuốc hồi phục sau trận hoặc bỏ chạy.";
      return;
    }
    const damage=Math.max(3,Math.floor(rand(5,9)+pet.level*1.5));
    e.hp=Math.max(0,e.hp-damage);
    if(e.hp<=0) {
      $("battle-message").textContent=`${pet.name} đánh trúng ${e.name} gây ${damage} sát thương. Đối thủ đã kiệt sức!`;
      gainXP(25); state.gold+=5; updateBattleUI(); updateUI();
      log(`${pet.name} thắng trận! Nhận 25 XP và 5 xu.`);
      setTimeout(closeEncounter,1400);
      return;
    }
    $("battle-message").textContent=`${pet.name} gây ${damage} sát thương! ${e.name} chuẩn bị phản công...`;
    updateBattleUI();
    setTimeout(wildCounterAttack,550);
  }

  function wildCounterAttack() {
    const e=state.encounter; if(!e) return;
    const pet=getActivePet();
    if(!pet) {
      $("battle-message").textContent="Đội của bạn không còn quái có thể chiến đấu. Hãy bỏ chạy!";
      updateBattleUI(); return;
    }
    const damage=Math.max(2,Math.floor(rand(3,7)+e.level*1.1));
    pet.hp=Math.max(0,pet.hp-damage);
    if(pet.hp<=0) {
      $("battle-message").textContent=`${pet.name} nhận ${damage} sát thương và đã ngất! Hãy đổi quái.`;
      const next=state.team.findIndex((p,i)=>i!==state.activePet&&p.hp>0);
      if(next>=0) state.activePet=next;
    } else {
      $("battle-message").textContent=`${e.name} phản công, gây ${damage} sát thương lên ${pet.name}!`;
    }
    updateBattleUI(); updateUI();
  }

  function switchPet() {
    if(!state.encounter) return;
    const alive=state.team.map((p,i)=>({p,i})).filter(x=>x.p.hp>0);
    if(alive.length<=1) {
      $("battle-message").textContent="Bạn không có sinh vật khác còn HP để đổi.";
      return;
    }
    const current=state.activePet;
    const next=alive.find(x=>x.i!==current);
    if(next) {
      state.activePet=next.i;
      $("battle-message").textContent=`Bạn đổi sang ${next.p.name}! ${state.encounter.name} có thể phản công...`;
      updateBattleUI();
      setTimeout(wildCounterAttack,450);
    }
  }

  function throwBall() {
    const e=state.encounter; if(!e) return;
    if(state.balls<=0) { $("battle-message").textContent="Bạn đã hết bóng! Hãy mua thêm ở túi đồ."; return; }
    state.balls--;
    const hpBonus=1-(e.hp/e.maxHp);
    const chance=Math.min(.94,e.catch+hpBonus*.38);
    if(Math.random()<chance) {
      if(state.team.length>=6) {
        state.gold+=10;
        $("battle-message").textContent=`Bắt được ${e.name}, nhưng đội đã đủ 6 con. Bạn nhận 10 xu thay thế.`;
        gainXP(15); updateUI(); setTimeout(closeEncounter,1300);
      } else {
        state.team.push({name:e.name,emoji:e.emoji,level:e.level,hp:e.maxHp,maxHp:e.maxHp});
        $("battle-message").textContent=`Tuyệt vời! Bạn đã thu phục ${e.name}!`;
        gainXP(20); updateUI(); setTimeout(closeEncounter,1300);
      }
      log(`Thu phục thành công ${e.name}!`);
    } else {
      $("battle-message").textContent=`${e.name} thoát khỏi bóng! Thử làm nó yếu hơn rồi bắt lại.`;
      updateBattleUI(); updateUI();
    }
  }

  function weakenWild() {
    // Giữ tên hàm cũ để tương thích nếu sau này bổ sung thêm nút kỹ năng.
    playerAttack();
  }

  function runAway() {
    if(!state.encounter) return;
    const name=state.encounter.name; closeEncounter();
    log(`Bạn đã rời khỏi trận gặp ${name}.`);
  }

  function gainXP(amount) {
    state.player.xp+=amount;
    while(state.player.xp>=100) {
      state.player.xp-=100; state.player.level++;
      state.gold+=10; toast(`Lên cấp ${state.player.level}! Nhận thêm 10 xu.`);
    }
  }

  function move(dx,dy) {
    if(state.encounter) return;
    const p=state.player;
    const nx=Math.max(18,Math.min(W-18,p.x+dx*p.speed));
    const ny=Math.max(24,Math.min(H-20,p.y+dy*p.speed));
    p.x=nx;p.y=ny;
    if(dx<0)state.facing="left"; if(dx>0)state.facing="right";
    if(dy<0)state.facing="up"; if(dy>0)state.facing="down";
    if(dx||dy) {
      state.steps++;
      if(state.steps%7===0) {
        const inGrass=state.grass.some(g=>Math.hypot(g.x-p.x,g.y-p.y)<24);
        if(inGrass&&Math.random()<.34) startEncounter();
      }
    }
  }

  function gameLoop() {
    let dx=0,dy=0;
    if(state.keys.ArrowLeft||state.keys.a)dx--;
    if(state.keys.ArrowRight||state.keys.d)dx++;
    if(state.keys.ArrowUp||state.keys.w)dy--;
    if(state.keys.ArrowDown||state.keys.s)dy++;
    if(dx&&dy){dx*=.707;dy*=.707;}
    if(dx||dy) move(dx,dy);
    requestAnimationFrame(gameLoop);
  }

  function interact() {
    const p=state.player;
    if(Math.hypot(p.x-610,p.y-375)<65) {
      log("Người hướng dẫn: Bụi cỏ là nơi sinh vật hoang dã xuất hiện. Làm yếu chúng để dễ thu phục hơn nhé!");
      toast("Hãy khám phá bụi cỏ để tìm thú!");
    } else {
      log("Không có ai ở gần để trò chuyện.");
    }
  }

  function saveGame() {
    const data={player:state.player,balls:state.balls,potions:state.potions,gold:state.gold,team:state.team};
    try { localStorage.setItem(SAVE_KEY,JSON.stringify(data)); toast("Đã lưu tiến trình!"); log("Game đã được lưu trên trình duyệt."); }
    catch(err) { toast("Không thể lưu game trên trình duyệt này."); }
  }

  function loadGame() {
    try {
      const raw=localStorage.getItem(SAVE_KEY); if(!raw)return false;
      const d=JSON.parse(raw);
      if(!d || !d.player || !Array.isArray(d.team)) return false;
      Object.assign(state.player,d.player);
      state.balls=Number(d.balls)||0; state.potions=Number(d.potions)||0;
      state.gold=Number(d.gold)||0; state.team=d.team.slice(0,6);
      if(state.team.length===0) state.team=[{name:"Mầm Mèo",emoji:"🐱",level:1,hp:30,maxHp:30}];
      state.activePet=0;
      return true;
    } catch(e) { return false; }
  }

  function newGame() {
    if(!confirm("Bắt đầu game mới? Tiến trình đã lưu sẽ bị xóa."))return;
    localStorage.removeItem(SAVE_KEY);
    state.player={x:400,y:260,speed:3,level:1,xp:0};
    state.balls=8;state.potions=3;state.gold=30;
    state.team=[{name:"Mầm Mèo",emoji:"🐱",level:1,hp:30,maxHp:30}];
    state.activePet=0;state.encounter=null;
    $("battle-overlay").hidden=true;makeWorld();updateUI();log("Bạn bắt đầu chuyến phiêu lưu mới!");
  }

  $("throw-ball").addEventListener("click",throwBall);
  $("attack").addEventListener("click",playerAttack);
  $("switch-pet").addEventListener("click",switchPet);
  $("run-away").addEventListener("click",runAway);
  $("save-btn").addEventListener("click",saveGame);
  $("reset-btn").addEventListener("click",newGame);

  $("buy-ball").addEventListener("click",()=>{
    if(state.gold<15){toast("Bạn không đủ xu!");return;}
    state.gold-=15;state.balls+=3;updateUI();log("Bạn mua 3 bóng bắt.");
  });

  $("use-potion").addEventListener("click",()=>{
    if(!state.potions){toast("Bạn đã hết thuốc hồi phục!");return;}
    const pet=state.team.find(p=>p.hp<p.maxHp);
    if(!pet){toast("Đội của bạn đang đầy HP.");return;}
    pet.hp=Math.min(pet.maxHp,pet.hp+20);state.potions--;updateUI();
    log(`${pet.name} được hồi phục. HP hiện tại: ${pet.hp}/${pet.maxHp}.`);
  });

  window.addEventListener("keydown",e=>{
    const key=e.key.length===1?e.key.toLowerCase():e.key;
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();
    state.keys[key]=true;
    if(key==="e")interact();
    if(key===" "&&state.encounter)throwBall();
  });
  window.addEventListener("keyup",e=>{
    const key=e.key.length===1?e.key.toLowerCase():e.key;
    state.keys[key]=false;
  });
  window.addEventListener("blur",()=>{state.keys={};});

  document.querySelectorAll("[data-move]").forEach(btn=>{
    const dir=btn.dataset.move;
    const map={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
    const [dx,dy]=map[dir];
    const start=e=>{e.preventDefault();state.keys.ArrowUp=false;state.keys.ArrowDown=false;state.keys.ArrowLeft=false;state.keys.ArrowRight=false;move(dx,dy);};
    btn.addEventListener("pointerdown",start);
  });

  makeWorld();
  const loaded=loadGame();
  updateUI();
  if(loaded)log("Đã tải tiến trình đã lưu. Chúc bạn tiếp tục cuộc phiêu lưu!");
  render();
  gameLoop();
})();