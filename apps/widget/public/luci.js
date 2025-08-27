
(function(){
  if (window.__luciLoaded) return; window.__luciLoaded = true;
  const style = document.createElement('style');
  style.innerHTML = `
    #luci-bubble { position: fixed; bottom: 20px; right: 20px; width: 64px; height: 64px; border-radius: 50%; 
      box-shadow: 0 8px 20px rgba(0,0,0,.25); display:flex; align-items:center; justify-content:center; 
      background: #002e5b; color: white; cursor: pointer; z-index: 999999; font-weight: 700; }
    #luci-panel { position: fixed; bottom: 100px; right: 20px; width: 340px; height: 480px; background: #fff; 
      border-radius: 16px; box-shadow: 0 16px 40px rgba(0,0,0,.25); overflow: hidden; display:none; z-index: 999999; }
    #luci-header { background: #002e5b; color: #fff; padding: 12px 16px; font-weight:700; }
    #luci-body { padding: 10px; height: 360px; overflow-y: auto; font-family: system-ui, -apple-system, Arial; }
    #luci-input { display:flex; gap:8px; padding: 8px; border-top:1px solid #eee; }
    #luci-input input{ flex:1; padding:10px; border:1px solid #ddd; border-radius:10px; }
    #luci-input button{ padding:10px 14px; border:0; border-radius:10px; background:#ff7f32; color:#fff; font-weight:700; cursor:pointer; }
    .msg{ margin:8px 0; padding:10px 12px; border-radius:10px; max-width: 90%; }
    .msg.you{ background:#f1f5f9; margin-left:auto; }
    .msg.bot{ background:#eef2ff; }
  `;
  document.head.appendChild(style);

  const bubble = document.createElement('div');
  bubble.id = 'luci-bubble';
  bubble.innerText = 'LUCI';
  document.body.appendChild(bubble);

  const panel = document.createElement('div');
  panel.id = 'luci-panel';
  panel.innerHTML = `
    <div id="luci-header">Surf House Estilo Libre · LUCI</div>
    <div id="luci-body"></div>
    <div id="luci-input">
      <input id="luci-text" placeholder="Escribe tu mensaje..." />
      <button id="luci-send">Enviar</button>
    </div>
  `;
  document.body.appendChild(panel);

  const body = panel.querySelector('#luci-body');
  function pushMsg(text, who){
    const div = document.createElement('div');
    div.className = 'msg ' + (who || 'bot');
    div.innerText = text;
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
  }

  bubble.addEventListener('click', () => {
    panel.style.display = panel.style.display === 'none' || panel.style.display === '' ? 'block' : 'none';
    if(body.childElementCount===0){
      pushMsg('¡Hola! Soy LUCI 🤖 ¿Para qué fechas te gustaría venir y cuántas personas son?', 'bot');
    }
  });

  panel.querySelector('#luci-send').addEventListener('click', async () => {
    const input = panel.querySelector('#luci-text');
    const text = input.value.trim();
    if(!text) return;
    pushMsg(text, 'you');
    input.value = '';
    try{
      const resp = await fetch('/api/luci/message', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ text }) });
      const data = await resp.json();
      pushMsg(data.reply || 'Gracias, enseguida te respondo.', 'bot');
    }catch(e){
      pushMsg('Ups, hubo un error. Intenta de nuevo.', 'bot');
    }
  });
})();
