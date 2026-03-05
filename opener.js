(async function() {
  const saveKey = 'autoOpenState';
  const colors = {"Uncommon":"#28ff00","Rare":"#0800ff","Epic":"#ff0000","Legendary":"orange","Chroma":"#00ffef","Mystical":"#9f00ff"};
  let collected = {"Uncommon":{},"Rare":{},"Epic":{},"Legendary":{},"Chroma":{},"Mystical":{}};
  let recentUnique = 'NONE', recentRare = 'NONE', opened = 0, logs = [], timer, packChoice = null, panel;

  function saveState() { localStorage.setItem(saveKey, JSON.stringify({collected, opened, logs, packChoice})); }
  function loadState() {
    try {
      let st = JSON.parse(localStorage.getItem(saveKey));
      if(!st) return false;
      Object.assign(collected, st.collected);
      opened = st.opened || 0;
      logs = st.logs || [];
      packChoice = st.packChoice;
      return true;
    } catch(e) { return false; }
  }

  window.viewFullLogs = function() {
    let box = document.createElement('div');
    box.style.cssText = `position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:80%;max-width:400px;height:80%;max-height:600px;padding:20px;background:#222;color:#fff;border-radius:15px;overflow-y:auto;z-index:999999;`;
    box.innerHTML = '<h2 style="text-align:center;">History</h2>';
    logs.forEach(i => box.innerHTML += `<p style="margin:4px 0;color:${colors[i.rarity]||'#fff'}">${i.name} (${i.rarity})</p>`);
    let btn = document.createElement('button');
    btn.innerText = 'Close';
    btn.onclick = () => document.body.removeChild(box);
    box.appendChild(btn);
    document.body.appendChild(box);
  };

  function resetReloadTimer() { clearTimeout(timer); saveState(); timer = setTimeout(() => location.reload(), 60000); }

  async function run() {
    if(!panel) {
      panel = document.createElement('div');
      panel.style.cssText = `position:absolute;top:10px;right:10px;width:250px;padding:16px;border-radius:15px;z-index:1000;background:linear-gradient(270deg,#fff800,#ff00f0);background-size:400%;animation:shift 5s infinite;`;
      document.body.appendChild(panel);
      let s = document.createElement('style');
      s.textContent = `@keyframes shift{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}`;
      document.head.appendChild(s);
    }

    while(true) {
      try {
        const res = await fetch('/api/open', {
          method: 'POST',
          headers: {"Accept":"application/json","authorization":triangulet.tokenraw,"Content-Type":"application/json"},
          body: JSON.stringify({capsule: packChoice})
        });

        if(res.status === 429) {
          await new Promise(r => setTimeout(r, 50));
          continue;
        }

        const r = await res.json();
        if(r && r.trian) {
          resetReloadTimer();
          if(r.new) recentUnique = `<span style="color:${colors[r.rarity]}">${r.trian}</span>`;
          if(r.rarity === 'Chroma' || r.rarity === 'Mystical') recentRare = `<span style="color:${colors[r.rarity]}">${r.trian}</span>`;
          collected[r.rarity][r.trian] = (collected[r.rarity][r.trian]||0)+1;
          opened++;
          logs.push({name:r.trian, rarity:r.rarity});

          panel.innerHTML = `<h3 style="color:${colors[r.rarity]}">${r.rarity} ${r.trian}</h3><p>RARE: ${recentRare}</p><p>UNIQUE: ${recentUnique}</p><p>OPENED: ${opened}</p><button onclick="viewFullLogs()">Logs</button>`;
          Object.keys(collected).forEach(rar => {
            Object.keys(collected[rar]).forEach(n => {
              panel.innerHTML += `<p style="margin:0;font-size:12px;color:${colors[rar]}">${n}: ${collected[rar][n]}x</p>`;
            });
          });

          if(r.rarity === 'Mystical') { location.reload(); break; }
        }
      } catch(e) {}
      await new Promise(r => setTimeout(r, 115));
    }
  }

  const data = await (await fetch('/data/trians', {headers:{"authorization":triangulet.tokenraw}})).json();
  const packs = data.ValuesnCapsules.map(x => x.name);
  loadState();
  let sp = prompt(`Pack (${packChoice || 'none'}):\n${packs.join(', ')}`);
  if(sp && packs.includes(sp)) packChoice = sp;
  if(packChoice) run();
})();
